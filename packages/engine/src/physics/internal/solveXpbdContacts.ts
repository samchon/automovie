import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";
import type { AutoMovieEnginePhysicsContactTypes } from "../AutoMovieEnginePhysicsContactTypes";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../AutoMovieEngineXpbdCollider";
import { AutoMovieEngineXpbdMath } from "../AutoMovieEngineXpbdMath";
import { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";
import type { IAutoMovieXpbdContactRow } from "./IAutoMovieXpbdContactRow";
import { physicalContactPatchRadius } from "./physicalContactPatchRadius";
import { physicalShapePenetration } from "./physicalShapePenetration";
import { prepareCorrectXpbdContactRow } from "./prepareCorrectXpbdContactRow";
import { preparePairXpbdContactRow } from "./preparePairXpbdContactRow";

/*
 * The contact phase of one extended position-based dynamics step (Mueller,
 * Macklin, Chentanez, Jeschke and Kim 2020, section 3.5 and 3.6).
 *
 * `detect` finds the overlapping collider pairs at the step's predicted poses
 * and keeps each one's witnesses in its bodies' frames. `positions` resolves
 * each contact's depth beyond the allowed error along its fixed normal, as a
 * compliant constraint whose stiffness is a spring of the world's contact
 * frequency on the pair's effective mass (Macklin, Mueller and Chentanez 2016:
 * compliance `alpha = 1 / k`), and removes its tangential slip up to the
 * friction cone `lambda_t <= mu lambda_n`, each point taking the share its own
 * normal multiplier allows. Friction acts on each patch at its centroid, so a
 * patch also resists turning about its normal: its relative turn is removed up
 * to the Coulomb torsional limit `mu r sum(lambda_n)` of a uniformly pressed
 * patch, `r` its torsional radius (`physicalContactPatchRadius`).
 * `solveXpbdContactVelocities`, one Gauss-Seidel sweep over the points that
 * the world repeats as often as the position passes, applies dynamic friction,
 * an impulse against the slip of at most what the cone leaves over all sweeps,
 * `(mu lambda_n - lambda_t) / h`, and at most what stops the slip, likewise
 * about the normal, then sets the normal velocity to the restitution of the
 * pre-step approach when that approach is faster than gravity gives in two
 * substeps, and to rest otherwise.
 */
export namespace solveXpbdContacts {
  /*
   * Find the overlapping pairs at the predicted poses and their manifolds: each
   * responding pair contributes one contact per point of its patch
   * (`physicalShapeContactManifold`, features within `band` of the deepest
   * plane), or its nearest-feature witnesses when the patch is a single
   * crossing; a pair with a sensor contributes one overlap record.
   * Parameter filter: The pair filter.
   * Parameter band: Depth below a support plane still counted as touching, metres.
   * Returns: The contacts among every collider, in creation order, in pair
   * order; sensors included, flagged by their colliders.
   */
  export function prepareDetect(
    filter: AutoMovieEngineXpbdWorld.Filter,
    band: number,
  ): (
    colliders: readonly AutoMovieEngineXpbdCollider[],
  ) => () => AutoMovieEngineXpbdWorld.IContact[] {
    return (colliders) => {
      const hasRound: boolean = colliders.some(
        ({ shape }): boolean =>
          shape.kind === "sphere" || shape.kind === "capsule",
      );
      const prepared = colliders.map(({ shape, sensor }) => ({
        round: shape.kind === "sphere" || shape.kind === "capsule",
        contact: hasRound ? prepareContact(shape) : null,
        feature: sensor
          ? null
          : AutoMovieEnginePhysics.preparePhysicalShapeContactFeature(
              shape,
              band,
            ),
      }));
      return () => {
        const found: AutoMovieEngineXpbdWorld.IContact[] = [];
        let pair: number = 0;
        for (const candidate of overlapping(colliders)) {
          const i: number = Math.floor(candidate / colliders.length);
          const j: number = candidate - i * colliders.length;
          const a: AutoMovieEngineXpbdCollider = colliders[i]!;
          const b: AutoMovieEngineXpbdCollider = colliders[j]!;
          if (!filter(a, b)) continue;
          const first = prepared[i]!;
          const second = prepared[j]!;
          const measured: IAutoMoviePhysicalShapePairContact | null =
            first.contact !== null &&
            second.contact !== null &&
            (first.round || second.round)
              ? AutoMovieEnginePhysics.readShapePairContact(
                  first.contact(),
                  second.contact(),
                  a.bodyPose(),
                  b.bodyPose(),
                )
              : measurePolytopePair(a, b);
          if (measured === null || measured.distance > 0) continue;
          const patch: AutoMovieEnginePhysicsContactTypes.IPoint[] =
            first.feature === null || second.feature === null
              ? []
              : AutoMovieEnginePhysics.readPhysicalShapeContactManifold(
                  band,
                  first.feature(a.bodyPose(), measured.normal),
                  second.feature(
                    b.bodyPose(),
                    AutoMovieEngineVector3.scale(measured.normal, -1),
                  ),
                  measured.normal,
                );
          const points: AutoMovieEnginePhysicsContactTypes.IPoint[] = patch.length
            ? patch
            : [{ pointA: measured.pointA, pointB: measured.pointB }];
          const twistRadius: number = physicalContactPatchRadius(
            points.map(
              (
                point: AutoMovieEnginePhysicsContactTypes.IPoint,
              ): IAutoMovieVector3 => point.pointA,
            ),
            measured.normal,
          );
          for (const point of points) {
            const gap: number = AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(point.pointB, point.pointA),
              measured.normal,
            );
            const relative: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              a.body.velocityAtPoint(point.pointA),
              b.body.velocityAtPoint(point.pointB),
            );
            found.push({
              a,
              b,
              pair,
              normal: measured.normal,
              localA: local(a.body, point.pointA),
              localB: local(b.body, point.pointB),
              friction: (a.friction + b.friction) / 2,
              restitution: (a.restitution + b.restitution) / 2,
              normalLambda: 0,
              tangentLambda: { x: 0, y: 0, z: 0 },
              tangentImpulse: 0,
              frictionImpulse: { x: 0, y: 0, z: 0 },
              twistRadius,
              twistLambda: 0,
              twistImpulse: 0,
              approach: AutoMovieEngineVector3.dot(relative, measured.normal),
              separation: gap,
              detected: gap,
              velocityImpulse: 0,
            });
          }
          pair++;
        }
        return found;
      };
    };
  }

  /*
   * One position pass over the contacts.
   * Parameter h: The substep, seconds.
   * Parameter allowed: The depth left uncorrected, metres.
   * Parameter frequency: The contact spring's natural frequency, hertz.
   * Returns: One pass over the step's contacts, sensors skipped, with the
   * pass's articulated response (`prepareRespondXpbdArticulation`): a jointed
   * body's correction moves its whole tree along its joints' free axes; each
   * body alone when absent.
   */
  export function preparePositions(
    h: number,
    allowed: number,
    frequency: number,
  ): (
    patches: AutoMovieEngineXpbdWorld.IPatches,
    trees?: AutoMovieEngineXpbdWorld.IArticulationResponder,
  ) => void {
    const correct: ReturnType<typeof prepareCorrectXpbdContactRow> =
      prepareCorrectXpbdContactRow(2 * Math.PI * frequency, h);
    return (patches, trees) => {
      for (const patch of patches) {
        for (const contact of patch) {
          const first: AutoMovieEngineXpbdBody = contact.a.body;
          const second: AutoMovieEngineXpbdBody = contact.b.body;
          const armA: IAutoMovieVector3 = AutoMovieEngineXpbdWorld.arm(
            first,
            contact.localA,
          );
          const armB: IAutoMovieVector3 = AutoMovieEngineXpbdWorld.arm(
            second,
            contact.localB,
          );
          const depth: number = -AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.add(second.center, armB),
              AutoMovieEngineVector3.add(first.center, armA),
            ),
            contact.normal,
          );
          contact.separation = -depth;
          if (depth <= allowed && contact.normalLambda <= 0) continue;
          const away: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            contact.normal,
            -1,
          );
          contact.normalLambda += correct(
            trees,
            first,
            second,
            away,
            depth - allowed,
            armA,
            armB,
            contact.normalLambda,
          );
        }

        // Static friction acts on the patch as a whole, at its centroid with
        // the patch's normal multiplier (patch friction): it undoes the
        // centroid's tangential slip of the substep while the accumulated
        // tangential multiplier stays inside the cone mu * sum(lambda_n).
        const head: AutoMovieEngineXpbdWorld.IContact = patch[0]!;
        const pressed: number = patch.reduce(
          (sum: number, contact: AutoMovieEngineXpbdWorld.IContact): number =>
            sum + contact.normalLambda,
          0,
        );
        if (pressed <= 0) continue;
        const first: AutoMovieEngineXpbdBody = head.a.body;
        const second: AutoMovieEngineXpbdBody = head.b.body;
        const localA: IAutoMovieVector3 = AutoMovieEngineVector3.mean(
          patch.map(
            (contact: AutoMovieEngineXpbdWorld.IContact): IAutoMovieVector3 =>
              contact.localA,
          ),
        );
        const localB: IAutoMovieVector3 = AutoMovieEngineVector3.mean(
          patch.map(
            (contact: AutoMovieEngineXpbdWorld.IContact): IAutoMovieVector3 =>
              contact.localB,
          ),
        );
        const armA: IAutoMovieVector3 = AutoMovieEngineXpbdWorld.arm(
          first,
          localA,
        );
        const armB: IAutoMovieVector3 = AutoMovieEngineXpbdWorld.arm(
          second,
          localB,
        );

        const slip: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.add(first.center, armA),
            previous(first, localA),
          ),
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.add(second.center, armB),
            previous(second, localB),
          ),
        );
        const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          slip,
          AutoMovieEngineVector3.scale(
            head.normal,
            AutoMovieEngineVector3.dot(slip, head.normal),
          ),
        );
        const length: number = AutoMovieEngineVector3.length(tangent);
        if (length > 0) {
          const back: IAutoMovieVector3 = {
            x: -tangent.x / length,
            y: -tangent.y / length,
            z: -tangent.z / length,
          };
          const bound: number = head.friction * pressed;
          const read: () => IAutoMovieXpbdContactRow = preparePairXpbdContactRow(
            trees,
            first,
            second,
            back,
            armA,
            armB,
          );
          for (;;) {
            const along: IAutoMovieXpbdContactRow = read();
            if (along.weight <= 0) break;
            const wanted: IAutoMovieVector3 = AutoMovieEngineVector3.add(
              head.tangentLambda,
              AutoMovieEngineVector3.scale(back, length / along.weight),
            );
            const size: number = AutoMovieEngineVector3.length(wanted);
            const next: IAutoMovieVector3 =
              size > bound
                ? AutoMovieEngineVector3.scale(wanted, bound / size)
                : wanted;
            const step: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              next,
              head.tangentLambda,
            );
            // The step along the slip moves the pair as the slip's own row; a
            // part of it off the slip (the cone's projection keeps it along
            // `back` here) moves them rigidly, as before.
            const amount: number = AutoMovieEngineVector3.dot(step, back);
            if (along.limit(amount)) continue;
            head.tangentLambda = next;
            along.apply(amount);
            const rest: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
              step,
              back,
              -amount,
            );
            if (AutoMovieEngineVector3.length(rest) > 0)
              AutoMovieEngineXpbdMath.apply(first, second, rest, armA, armB);
            break;
          }
        }

        // Static torsional friction on the patch: it undoes the pair's relative
        // turn about the normal this substep while the accumulated torsional
        // multiplier stays inside the patch's Coulomb limit mu r sum(lambda_n),
        // a zero-compliance XPBD row as the patch friction is.
        if (head.twistRadius > 0)
          twist(
            trees,
            head,
            armA,
            armB,
            head.friction * head.twistRadius * pressed,
          );
      }
    };
  }

  /*
   * Prepare fixed geometry once and keep any refusal at the first candidate
   * that reaches the pair's narrow phase.
   */
  function prepareContact(
    shape: IAutoMoviePhysicalShape,
  ): () => ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact> {
    try {
      const prepared = AutoMovieEnginePhysics.prepareShapeContact(shape);
      return () => prepared;
    } catch (error) {
      return () => {
        throw error;
      };
    }
  }

  /*
   * The collider pairs whose world bounds overlap and that may respond, each
   * coded `i * n + j` with creation indices `i < j` among `n` colliders, in
   * ascending order: the order of the plain double loop over creation order,
   * so the pair indices, the filter's calls and every later pass repeat it
   * bit for bit.
   *
   * Sort and sweep (Baraff 1992, "Dynamic Simulation of Non-Penetrating Rigid
   * Bodies", section 7.4; Ericson 2005, "Real-Time Collision Detection",
   * 7.5.1): sort by the lower endpoint on one axis, breaking ties by creation
   * index. For each interval, a later interval overlaps on that axis exactly
   * when its lower endpoint is at or below the current upper endpoint. Test
   * the other two axes with the same closed-boundary rule.
   *
   * Like Box2D's b2PairQueryCallback, scan only compatible response classes.
   * A dynamic collider scans the whole later suffix. An inactive collider
   * scans the dynamic suffix in the same order. Each eligible pair therefore
   * has exactly one visit if its projections overlap.
   * https://github.com/erincatto/box2d/blob/8c661469c9507d3ad6fbd2fea3f1aa71669c2fe3/src/broad_phase.c#L176-L220
   */
  function overlapping(
    colliders: readonly AutoMovieEngineXpbdCollider[],
  ): number[] {
    const n: number = colliders.length;
    let dynamicCount: number = 0;
    const worldBounds: IAutoMoviePhysicalShapeBounds.IResult[] = colliders.map(
      (
        collider: AutoMovieEngineXpbdCollider,
      ): IAutoMoviePhysicalShapeBounds.IResult => {
        if (collider.body.dynamic) ++dynamicCount;
        return collider.bounds();
      },
    );
    if (dynamicCount === 0) return [];
    const axis: keyof IAutoMovieVector3 = sweepAxis(worldBounds);
    const across: keyof IAutoMovieVector3 = axis === "y" ? "x" : "y";
    const depth: keyof IAutoMovieVector3 = axis === "z" ? "x" : "z";
    // Place the sweep coordinate first so all pairs use the same bound tests.
    const bounds: readonly IAutoMoviePhysicalShapeBounds.IResult[] =
      axis === "x"
        ? worldBounds
        : worldBounds.map(({ min, max }) => ({
            min: { x: min[axis], y: min[across], z: min[depth] },
            max: { x: max[axis], y: max[across], z: max[depth] },
          }));
    const order: number[] = Array.from(
      { length: n },
      (_: unknown, index: number): number => index,
    );
    order.sort(
      (p: number, q: number): number =>
        bounds[p]!.min.x - bounds[q]!.min.x || p - q,
    );
    const dynamicOrder: readonly number[] =
      dynamicCount === n
        ? order
        : order.filter((i: number): boolean => colliders[i]!.body.dynamic);
    const pairs: number[] = [];
    let dynamicBefore: number = 0;
    for (let s: number = 0; s < n; s++) {
      const i: number = order[s]!;
      const bi: IAutoMoviePhysicalShapeBounds.IResult = bounds[i]!;
      const a: AutoMovieEngineXpbdBody = colliders[i]!.body;
      const dynamic: boolean = a.dynamic;
      if (dynamic) ++dynamicBefore;
      const later: readonly number[] = dynamic ? order : dynamicOrder;
      const start: number = dynamic ? s + 1 : dynamicBefore;
      const end: number = bi.max.x;
      for (let r: number = start; r < later.length; r++) {
        const j: number = later[r]!;
        const bj: IAutoMoviePhysicalShapeBounds.IResult = bounds[j]!;
        if (bj.min.x > end) break;
        if (
          a === colliders[j]!.body ||
          bi.min.y > bj.max.y ||
          bj.min.y > bi.max.y ||
          bi.min.z > bj.max.z ||
          bj.min.z > bi.max.z
        )
          continue;
        pairs.push(i < j ? i * n + j : j * n + i);
      }
    }
    return pairs.sort((p: number, q: number): number => p - q);
  }

  /** Estimate which projection has the greatest separation across its span. */
  function sweepAxis(
    bounds: readonly IAutoMoviePhysicalShapeBounds.IResult[],
  ): keyof IAutoMovieVector3 {
    // Small scenes use the original single sweep. Dense projections have a
    // shared coordinate and all score zero, so they keep X on the tie.
    if (bounds.length < 32) return "x";
    // Sample throughout creation order. This only selects the sort key. Every
    // collider still participates in the full sweep on the chosen projection.
    const stride: number = Math.ceil(bounds.length / 16);
    let best: keyof IAutoMovieVector3 = "x";
    let bestScore: number = 0;
    for (const axis of ["x", "y", "z"] as const) {
      let first: number = Infinity;
      let last: number = -Infinity;
      let latestStart: number = -Infinity;
      let earliestEnd: number = Infinity;
      for (let i: number = 0; i < bounds.length; i += stride) {
        const { min, max }: IAutoMoviePhysicalShapeBounds.IResult =
          bounds[i]!;
        first = Math.min(first, min[axis]);
        last = Math.max(last, max[axis]);
        latestStart = Math.max(latestStart, min[axis]);
        earliestEnd = Math.min(earliestEnd, max[axis]);
      }
      const score: number = (latestStart - earliestEnd) / (last - first);
      if (score > bestScore) {
        best = axis;
        bestScore = score;
      }
    }
    return best;
  }

  /*
   * Two polytopes are tested by GJK and, when they overlap, measured by EPA
   * (physicalShapePenetration).
   */
  function measurePolytopePair(
    a: AutoMovieEngineXpbdCollider,
    b: AutoMovieEngineXpbdCollider,
  ): IAutoMoviePhysicalShapePairContact | null {
    const deep: physicalShapePenetration.IResult | null =
      physicalShapePenetration(a.support(), b.support());
    return deep === null
      ? null
      : {
          distance: -deep.depth,
          normal: deep.normal,
          pointA: deep.pointA,
          pointB: deep.pointB,
        };
  }

  /*
   * A world witness as a body-frame offset from the centre.
   */
  function local(
    body: AutoMovieEngineXpbdBody,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(body.orientation),
      AutoMovieEngineVector3.subtract(point, body.center),
    );
  }

  /*
   * Where a body-frame offset was at the start of the step.
   */
  function previous(
    body: AutoMovieEngineXpbdBody,
    offset: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const rotation: IAutoMovieQuaternion = body.previousOrientation;
    return AutoMovieEngineVector3.add(
      body.previousCenter,
      AutoMovieEngineQuaternion.rotateVector(rotation, offset),
    );
  }

  /*
   * One static torsional friction correction of a patch: the pair's relative
   * turn about the normal since the substep's start, `theta`, is undone by the
   * multiplier change `dlambda = -theta / w` (Mueller et al. 2020, eq. 4 with
   * zero compliance), `w` the row's generalised inverse inertia about the
   * normal, while the accumulated multiplier stays within `bound`. A move
   * that would carry a joint axis onto a bound holds that axis and is solved
   * again, as the patch friction's is.
   */
  function twist(
    trees: AutoMovieEngineXpbdWorld.IArticulationResponder | undefined,
    head: AutoMovieEngineXpbdWorld.IContact,
    armA: IAutoMovieVector3,
    armB: IAutoMovieVector3,
    bound: number,
  ): void {
    const first: AutoMovieEngineXpbdBody = head.a.body;
    const second: AutoMovieEngineXpbdBody = head.b.body;
    const turned: number = AutoMovieEngineVector3.dot(
      head.normal,
      AutoMovieEngineVector3.subtract(turn(first), turn(second)),
    );
    if (turned === 0) return;
    const read: () => IAutoMovieXpbdContactRow = prepareTwistRow(
      trees,
      first,
      second,
      head.normal,
      armA,
      armB,
    );
    for (;;) {
      const row: IAutoMovieXpbdContactRow = read();
      if (row.weight <= 0) return;
      const next: number = Math.min(
        bound,
        Math.max(-bound, head.twistLambda - turned / row.weight),
      );
      const amount: number = next - head.twistLambda;
      if (row.limit(amount)) continue;
      head.twistLambda = next;
      row.apply(amount);
      return;
    }
  }

  /*
   * A body's turn since the substep's start as a rotation vector, `2 vec(q
   * q_prev^-1)` on the shorter arc, the rotation its derived angular velocity
   * carries (`AutoMovieEngineXpbdIntegration.derive`), radians.
   */
  function turn(body: AutoMovieEngineXpbdBody): IAutoMovieVector3 {
    const dq: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      body.orientation,
      AutoMovieEngineQuaternion.inverse(body.previousOrientation),
    );
    const sign: number = dq.w < 0 ? -2 : 2;
    return { x: sign * dq.x, y: sign * dq.y, z: sign * dq.z };
  }

  /*
   * A patch's torsional row: a unit moment about the normal on the first body
   * and its opposite on the second. A jointed body takes it through its tree
   * as a couple, two opposite unit impulses half a metre either side of the
   * patch's centroid across the normal, whose spatial impulse is exactly that
   * moment (`respondXpbdArticulation`, which sums the impulses on one tree);
   * a body no tree answers for turns rigidly by `I^-1` of the moment. The row
   * is read at the trees' axes as they are held then.
   */
  function prepareTwistRow(
    trees: AutoMovieEngineXpbdWorld.IArticulationResponder | undefined,
    first: AutoMovieEngineXpbdBody,
    second: AutoMovieEngineXpbdBody,
    normal: IAutoMovieVector3,
    armA: IAutoMovieVector3,
    armB: IAutoMovieVector3,
  ): () => IAutoMovieXpbdContactRow {
    const seed: IAutoMovieVector3 =
      Math.abs(normal.x) <= Math.abs(normal.y) &&
      Math.abs(normal.x) <= Math.abs(normal.z)
        ? { x: 1, y: 0, z: 0 }
        : Math.abs(normal.y) <= Math.abs(normal.z)
          ? { x: 0, y: 1, z: 0 }
          : { x: 0, y: 0, z: 1 };
    // (lever, push, normal) is right-handed, so the couple's moment is
    // 2 (lever / 2) x push = normal.
    const lever: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(seed, normal),
    );
    const push: IAutoMovieVector3 = AutoMovieEngineVector3.cross(normal, lever);
    function couple(
      body: AutoMovieEngineXpbdBody,
      arm: IAutoMovieVector3,
      sign: number,
    ): AutoMovieEngineXpbdWorld.IPointImpulse[] {
      return [0.5, -0.5].map((side) => ({
        body,
        point: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(body.center, arm),
          AutoMovieEngineVector3.scale(lever, side),
        ),
        direction: AutoMovieEngineVector3.scale(push, sign * Math.sign(side)),
      }));
    }
    const onFirst: readonly AutoMovieEngineXpbdWorld.IPointImpulse[] = couple(
      first,
      armA,
      1,
    );
    const onSecond: readonly AutoMovieEngineXpbdWorld.IPointImpulse[] = couple(
      second,
      armB,
      -1,
    );
    return () => {
      const impulses: AutoMovieEngineXpbdWorld.IPointImpulse[] = [];
      if (trees?.has(first) === true) impulses.push(...onFirst);
      if (trees?.has(second) === true) impulses.push(...onSecond);
      const response: AutoMovieEngineXpbdWorld.IPointResponse | null =
        impulses.length === 0 ? null : trees!.respond(impulses);

      // A body no tree answers for turns rigidly, as it does alone.
      const rigidFirst: boolean = response === null || trees?.has(first) !== true;
      const rigidSecond: boolean =
        response === null || trees?.has(second) !== true;
      return {
        weight:
          (response?.weight ?? 0) +
          (rigidFirst ? AutoMovieEngineXpbdMath.weight(first, normal) : 0) +
          (rigidSecond ? AutoMovieEngineXpbdMath.weight(second, normal) : 0),
        limit: (scale: number): boolean => response?.limit(scale) === true,
        apply: (scale: number): void => {
          response?.apply(scale);
          const moment: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            normal,
            scale,
          );
          if (rigidFirst)
            AutoMovieEngineXpbdMath.displace(
              first,
              ORIGIN,
              first.frozenInverseInertia(moment),
            );
          if (rigidSecond)
            AutoMovieEngineXpbdMath.displace(
              second,
              ORIGIN,
              second.frozenInverseInertia(
                AutoMovieEngineVector3.scale(moment, -1),
              ),
            );
        },
      };
    };
  }
}

/*
 * The zero displacement of a pure turn.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
