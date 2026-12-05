import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdMath } from "../../physics/AutoMovieEngineXpbdMath";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { readXpbdWorldArm } from "../xpbd-world/readXpbdWorldArm";
import type { IAutoMovieXpbdContactRow } from "./IAutoMovieXpbdContactRow";
import { prepareCorrectXpbdContactRow } from "./prepareCorrectXpbdContactRow";
import { preparePairXpbdContactRow } from "./preparePairXpbdContactRow";

/**
 * One position pass over the contacts.
 * Parameter h: The substep, seconds.
 * Parameter allowed: The depth left uncorrected, metres.
 * Parameter frequency: The contact spring's natural frequency, hertz.
 * Returns: One pass over the step's contacts, sensors skipped, with the
 * pass's articulated response (`prepareRespondXpbdArticulation`): a jointed
 * body's correction moves its whole tree along its joints' free axes; each
 * body alone when absent.
 */
export function prepareSolveXpbdContactPositions(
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
        const armA: IAutoMovieVector3 = readXpbdWorldArm(
          first,
          contact.localA,
        );
        const armB: IAutoMovieVector3 = readXpbdWorldArm(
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
      const armA: IAutoMovieVector3 = readXpbdWorldArm(
        first,
        localA,
      );
      const armB: IAutoMovieVector3 = readXpbdWorldArm(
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

/**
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

/**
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

/**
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

/**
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

/**
 * The zero displacement of a pure turn.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
