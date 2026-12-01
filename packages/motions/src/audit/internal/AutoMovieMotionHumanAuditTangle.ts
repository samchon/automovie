import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSchedule,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { personContactSupport } from "../../law/internal/personContactSupport";
import { AutoMovieMotionHumanAuditMotion } from "./AutoMovieMotionHumanAuditMotion";
import { AutoMovieMotionHumanAuditTangleMargin } from "./AutoMovieMotionHumanAuditTangleMargin";
import { AutoMovieMotionHumanAuditTangleModel } from "./AutoMovieMotionHumanAuditTangleModel";
import type { IAutoMovieMotionHumanAuditExemption } from "./IAutoMovieMotionHumanAuditExemption";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";

/*
 * How deep a displayed body's own parts pass into one another: the tangle a
 * limb crossing through the trunk, a hand buried in the head or two legs run
 * through each other shows on screen.
 *
 * Every collider segment carries probes: the corners of its shapes as drawn,
 * and three points along its bone from its joint to each child joint, so a limb
 * that crosses another like an X, with no corner inside, is still read by its
 * axis. A probe's depth in another segment is how far it lies below that
 * segment's surface, exactly for a convex hull (the least distance to its face
 * planes) and by the engine's shape distance otherwise. The probes screen a
 * pair; wherever they read one whose shapes meet, the two segments' exact
 * convex depth is read too (`AutoMovieMotionHumanAuditTangleMargin.exact`), so
 * a face that passes between another's corners is not read short.
 *
 * Two readings are removed because they are the body's build and not the
 * motion's doing:
 *
 * - Pairs that are one part or share a joint: a bone and its parent, or the
 *   nearest ancestor that carries a collider when the bones between carry none
 *   (the upper arm and the chest meet at the shoulder girdle, whose clavicle
 *   bone has no collider of its own); their colliders overlap at the joint by
 *   construction and fold into each other as it bends, within its range of
 *   motion. Also the hand with its own fingers, the foot with its toes, and the
 *   forearm with the digits hung directly on the hand, which ride the carpus
 *   the wrist joins to it (the thumb's metacarpal base meets the forearm's
 *   distal end on a flexed wrist);
 * - What two segments already share in the body's two reference postures, the
 *   rest T-pose it was modelled in and the quiet stance every performer starts
 *   from (`stand.posture`): the thighs meet at the crotch as the body was
 *   modelled, and the hanging upper arm lies against the ribs, where flesh
 *   gives and a convex collider does not. Two such surfaces slide along each
 *   other as the body moves (a walking arm passes the flank it hangs against),
 *   so a corner's depth counts only beyond the deepest any corner of its
 *   segment lies in the other in either reference posture: the practice of a
 *   self-collision matrix, which sets aside the pairs that collide in the
 *   default pose (Chitta, Sucan and Cousins 2012, MoveIt, IEEE Robot Autom Mag
 *   19:18). Where that reference depth is itself more than the skin gives
 *   (`AutoMovieEngineFilmTolerance.SELF`), the two convex colliders occupy one volume by their build, as
 *   the upper arm's and the trunk's do along the flank, and their corners are
 *   set aside altogether, as that matrix does; below it the reference depth is
 *   kept as the allowance. A point of a bone's axis keeps its own reference
 *   depth in every pair, so a limb that crosses another is read in full however
 *   much their surfaces share. A tangle of the quiet stance itself is not this
 *   reading's to find.
 *
 * A caller may also exempt the hand a law declares in contact with the person's
 * own body from the bone that carries the touched region, for the span of that
 * contact window (`exemptions`): the hand is meant to lie there. An arm's
 * segment a law declares lying on a segment of the same person (a self-hug's
 * forearm on the other forearm or on the chest) is read against that segment
 * only beyond `AutoMovieEngineFilmTolerance.SELF` over its window: a resting forearm may press the skin as
 * far as it gives, and no deeper.
 */
export namespace AutoMovieMotionHumanAuditTangle {
  /*
   * Read a person's self-penetration over the whole motion.
   *
   * The result is the one reading every pair at every grid instant gives
   * (pose at each instant, each pair keeping its deepest, first instant
   * on a tie), from fewer pair readings: a pair read at an instant is read
   * again only at the first instant its margin does not certify
   * (`AutoMovieMotionHumanAuditTangleMargin`, `advanceGrid`), the
   * margin being how far its depth can grow before it would add to the pair's
   * record and the bound how far its two segments can have moved, measured from
   * the motion's own poses on the grid.
   * Parameter motion: The motion.
   * Parameter subject: The person.
   * Parameter body: Their body.
   * Parameter rate: Grid samples per second.
   * Returns: The deepest pair and every pair.
   */
  export function measure(
    motion: IAutoMovieMotionHumanAuditMotion,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    rate: number = 24,
  ): IAutoMovieMotionHumanAuditTangle.IResult {
    const m: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
    const exempt: IAutoMovieMotionHumanAuditExemption[] = exemptions(motion, subject, body);
    const deepest: Map<string, IAutoMovieMotionHumanAuditTangle.IPair> =
      new Map();
    const times: number[] = AutoMovieMotionHumanAuditMotion.grid(0, motion.duration, rate);

    // Every instant's placed segments and each segment's travel to it, so a
    // pair read at an instant is next read at the first instant its margin
    // does not certify (`advanceGrid`); `due` holds that instant
    // per pair, by the pair's index.
    const frames: IAutoMovieMotionHumanColliders.IPlaced[][] = times.map(
      (t: number): IAutoMovieMotionHumanColliders.IPlaced[] =>
        HumanColliderPlacement(body, motion.bones(subject, t)),
    );
    const travelled: Float64Array[] = AutoMovieMotionHumanAuditTangleMargin.travel(m, frames);
    const count: number = m.parts.length;
    const due: Int32Array = new Int32Array(count * count);

    // Each pair's record, by its index: the greatest depth it read, or the
    // nanometre a first record must pass.
    const recorded: Float64Array = new Float64Array(count * count).fill(
      AutoMovieMotionHumanAuditTangleMargin.NANOMETRE,
    );
    for (let k: number = 0; k < times.length; k++) {
      const t: number = times[k]!;
      const skip: Set<string> = new Set();
      const pressed: Map<string, number> = new Map();
      for (const e of exempt)
        if (t >= e.from && t <= e.to)
          for (const key of e.pairs)
            if (e.depth === undefined) skip.add(key);
            else pressed.set(key, Math.max(pressed.get(key) ?? 0, e.depth));
      for (const pair of AutoMovieMotionHumanAuditTangleMargin.within(
        m,
        frames[k]!,
        skip,
        pressed,
        unordered,
        {
          due: (index: number): boolean => k >= due[index]!,

          // A pair read here cannot add to its record while both segments
          // travel less than its base plus the depth recorded for it (the
          // nanometre a depth must pass to be recorded at all, before any);
          // a pressed allowance only lowers what is read, so it is left
          // out. A pair whose bounding spheres were apart is not read
          // before the two travel the gap between them.
          heard: (
            index: number,
            base: number,
            apart: boolean,
            depth: number,
          ): void => {
            recorded[index] = Math.max(recorded[index]!, depth);
            const i: number = Math.floor(index / count);
            const j: number = index % count;
            due[index] = AutoMovieEngineSchedule.advanceGrid(
              k,
              times.length - 1,
              apart ? base : base + recorded[index]!,
              (from: number, to: number): number =>
                travelled[to]![i]! -
                travelled[from]![i]! +
                (travelled[to]![j]! - travelled[from]![j]!),
            );
          },
        },
      )) {
        const key: string = unordered(pair.a, pair.b);
        const known: IAutoMovieMotionHumanAuditTangle.IPair | undefined =
          deepest.get(key);
        if (known === undefined || pair.depth > known.depth)
          deepest.set(key, { ...pair, seconds: t });
      }
    }
    const pairs: IAutoMovieMotionHumanAuditTangle.IPair[] = [
      ...deepest.values(),
    ].sort(
      (
        x: IAutoMovieMotionHumanAuditTangle.IPair,
        y: IAutoMovieMotionHumanAuditTangle.IPair,
      ): number => y.depth - x.depth,
    );
    return {
      worst:
        pairs.length === 0
          ? { value: 0, seconds: 0, where: "none" }
          : {
              value: pairs[0]!.depth,
              seconds: pairs[0]!.seconds,
              where: `${pairs[0]!.a} in ${pairs[0]!.b}`,
            },
      pairs,
    };
  }

  /*
   * Every pair of segments that pass into each other in one pose.
   * Parameter body: The body.
   * Parameter bones: Its displayed bones.
   * Parameter skip: Unordered pair keys (`unordered`) not to read.
   * Parameter pressed: Unordered pair keys read only beyond a depth, metres: a
   * declared rest's give.
   * Returns: The pairs, each once, with the deeper direction.
   */
  export function pose(
    body: IAutoMovieMotionHumanBody,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    skip: ReadonlySet<string> = new Set(),
    pressed: ReadonlyMap<string, number> = new Map(),
  ): IAutoMovieMotionHumanAuditTangle.IPair[] {
    return AutoMovieMotionHumanAuditTangleMargin.within(
      body.tangle,
      HumanColliderPlacement(body, bones),
      skip,
      pressed,
      unordered,
    );
  }

  /*
   * Every segment of one body that passes into a segment of another body in one
   * pose. Two bodies share no joint and no rest pose, so every pair is read at
   * its full depth.
   * Parameter body: The body whose probes are read.
   * Parameter bones: Its displayed bones.
   * Parameter other: The body they are read against.
   * Parameter otherBones: That body's displayed bones.
   * Returns: The pairs, `a` of `body` in `b` of `other`, with `seconds` zero.
   */
  export function across(
    body: IAutoMovieMotionHumanBody,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    other: IAutoMovieMotionHumanBody,
    otherBones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ): IAutoMovieMotionHumanAuditTangle.IPair[] {
    return AutoMovieMotionHumanAuditTangleMargin.entering(
      body.tangle,
      HumanColliderPlacement(body, bones),
      other.tangle,
      HumanColliderPlacement(other, otherBones),
    );
  }

  /*
   * How far one arm's segments (the upper arm, the forearm, the hand and its
   * fingers) pass into the rest of the same body beyond their reference depths,
   * as degrees of turn at the shoulder: each probe's excess depth over its
   * distance from the shoulder joint. The reading the tangle audit makes of the
   * arm, in the unit a range of motion overshoot has, so a law that keeps an
   * arm clear keeps it clear by this audit's measure.
   * Parameter body: The body.
   * Parameter bones: Its posed bones.
   * Parameter side: The arm.
   * Parameter prepared: Optional exact placement of this body and bone map in the
   * same unchanged evaluation, in original profile order; computed here when
   * absent.
   * Parameter targets: The caller's list of the segments already prepared as
   * read-in targets (`prepareMotionHumanAuditDepths`), by index in
   * `prepared`; an entry must belong to the very placed segment at its index,
   * so a caller that replaces a placed segment between reads clears that
   * entry. A list of this read's own when absent.
   * Parameter exceeded: A monotone predicate for an optional lower-bound decision.
   * When absent every part is scored for the maximum.
   * Parameter among: Which of the arm's segments are read, against which of the
   * body's, and the depth past the reference each probe is allowed
   * (`IAmong`); every segment of the arm against the rest of the body, with
   * none allowed, when absent.
   * Returns: Degrees; 0 when no probe of the arm lies deeper than at rest or in
   * the quiet stance, by more than `among`'s allowance.
   *
   * The reading's broad phase: a pair whose parts' bounding spheres
   * (`IPart.radius` about `centre`) do not meet is read as clear without its
   * probes, and only a pair whose spheres meet has its probes read. A part's
   * sphere bounds its shapes, so two parts whose spheres do not meet touch
   * nowhere, and no corner probe of either lies in the other, while a corner's
   * reference depth is never below 0. The sphere test therefore proves a pair
   * clear and never refuses one; the probes alone refuse.
   */
  export function arm(
    body: IAutoMovieMotionHumanBody,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    side: AutoMovieHumanSide,
    prepared?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    targets: NonNullable<Parameters<typeof AutoMovieMotionHumanAuditTangleModel.beyond>[4]> = [],
    exceeded?: (degrees: number) => boolean,
    among?: IAutoMovieMotionHumanAuditTangle.IAmong,
  ): number {
    const allowance: number = among?.allowance ?? 0;
    const m: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
    const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      prepared ?? HumanColliderPlacement(body, bones);
    const shoulder: IAutoMovieVector3 = bones.get(
      side === "left" ? "leftUpperArm" : "rightUpperArm",
    )!.worldPosition;

    // Geometry stays fixed for this arm read; share only completed first-use
    // world placements, never depth or score results.
    const centres: IAutoMovieVector3[] = [];
    const points: IAutoMovieVector3[][] = [];
    function centre(part: number): IAutoMovieVector3 {
      let point: IAutoMovieVector3 | undefined = centres[part];
      if (point === undefined) {
        point = AutoMovieMotionHumanAuditTangleModel.centre(placed[part]!, m.parts[part]!);
        centres[part] = point;
      }
      return point;
    }

    // A positive depth still measures and clamps its lever on every query.
    function lever(part: number, corner: number): number {
      let list: IAutoMovieVector3[] | undefined = points[part];
      if (list === undefined) {
        list = [];
        points[part] = list;
      }
      let point: IAutoMovieVector3 | undefined = list[corner];
      if (point === undefined) {
        point = AutoMovieEngineVector3.add(
          placed[part]!.pose.position,
          AutoMovieEngineQuaternion.rotateVector(
            placed[part]!.pose.rotation,
            m.parts[part]!.probes[corner]!,
          ),
        );
        list[corner] = point;
      }
      return Math.max(1e-3, AutoMovieEngineVector3.distance(point, shoulder));
    }

    // The pairs the reading visits, in the order it visits them: fixed by the
    // model, the arm and `among`, so listed once for them and only their
    // spheres and probes are read per pose.
    const pairs: Int32Array = armPairs(m, side, among, placed);
    let worst: number = 0;
    for (let p: number = 0; p < pairs.length; p += 2) {
      const i: number = pairs[p]!;
      const j: number = pairs[p + 1]!;
      const reach: number = m.parts[i]!.radius + m.parts[j]!.radius;
      if (AutoMovieEngineVector3.distance(centre(i), centre(j)) >= reach)
        continue;
      const over: Float64Array = AutoMovieMotionHumanAuditTangleModel.beyond(m, placed, i, j, targets);
      for (let k: number = 0; k < over.length; k++) {
        const excess: number = over[k]! - allowance;
        if (excess <= 0) continue;
        const radius: number = lever(i, k);
        worst = Math.max(worst, ((excess / radius) * 180) / Math.PI);
        if (exceeded?.(worst)) return worst;
      }

      // The other part's probes inside the arm's part: a corner of the
      // belly lying in the forearm is the same tangle read from the other
      // side, and `pose` takes the deeper of the two, so an arm is clear
      // only when neither direction reads a depth.
      const under: Float64Array = AutoMovieMotionHumanAuditTangleModel.beyond(m, placed, j, i, targets);
      for (let k: number = 0; k < under.length; k++) {
        const excess: number = under[k]! - allowance;
        if (excess <= 0) continue;
        const radius: number = lever(j, k);
        worst = Math.max(worst, ((excess / radius) * 180) / Math.PI);
        if (exceeded?.(worst)) return worst;
      }
    }
    return worst;
  }

  /*
   * The key of an unordered pair of bones.
   * Parameter a: One bone.
   * Parameter b: The other.
   * Returns: The same key for either order.
   */
  export function unordered(
    a: AutoMovieHumanoidBone,
    b: AutoMovieHumanoidBone,
  ): string {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  }
}

/*
 * The (arm segment, body segment) index pairs `AutoMovieMotionHumanAuditTangle.arm`
 * reads, flattened, in the order it reads them: each of the arm's segments
 * that `among` names, against each segment of the rest of the body it names
 * that is neither the same part nor joined to it.
 *
 * They depend only on the model, the arm, the bones `among` names and the
 * bones the placement lists, so they are filtered once for those and kept, as
 * Bullet filters a pair once when it enters the overlapping pair cache and
 * dispatches only the pairs kept there
 * (`btHashedOverlappingPairCache::addOverlappingPair`, bullet3 d3afe76,
 * src/BulletCollision/BroadphaseCollision/btOverlappingPairCache.h:123). The
 * obstacle sets are shared records (`HumanArmObstacleBones`), so they key by
 * identity; the arm's few segment names key by value, so every sweep of the
 * same arm shares one list. A placement listing other bones is filtered on the
 * spot by the same rule.
 */
function armPairs(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  side: AutoMovieHumanSide,
  among: IAutoMovieMotionHumanAuditTangle.IAmong | undefined,
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): Int32Array {
  // A sweep reads its arm against the same few `among` records throughout.
  let byAmong:
    | WeakMap<object, Partial<Record<AutoMovieHumanSide, IArmPairs>>>
    | undefined = ARM_BY_AMONG.get(m);
  if (byAmong === undefined) ARM_BY_AMONG.set(m, (byAmong = new WeakMap()));
  let sides: Partial<Record<AutoMovieHumanSide, IArmPairs>> | undefined =
    byAmong.get(among ?? EVERY);
  if (sides === undefined) byAmong.set(among ?? EVERY, (sides = {}));
  const seen: IArmPairs | undefined = sides[side];
  if (seen !== undefined && sameBones(seen.bones, placed)) return seen.pairs;

  // A new `among` record names bones some earlier one may have named.
  let byObstacles: WeakMap<object, Map<string, IArmPairs>> | undefined =
    ARM_PAIRS.get(m);
  if (byObstacles === undefined)
    ARM_PAIRS.set(m, (byObstacles = new WeakMap()));
  let lists: Map<string, IArmPairs> | undefined = byObstacles.get(
    among?.obstacles ?? EVERY,
  );
  if (lists === undefined)
    byObstacles.set(among?.obstacles ?? EVERY, (lists = new Map()));
  const key: string =
    among === undefined ? side : `${side}:${[...among.segments].join(",")}`;
  let list: IArmPairs | undefined = lists.get(key);
  if (list === undefined || !sameBones(list.bones, placed)) {
    const mine: readonly boolean[] = m.arms[side];
    const out: number[] = [];
    for (let i: number = 0; i < placed.length; i++) {
      if (!mine[i]) continue;
      if (among !== undefined && !among.segments.has(placed[i]!.bone)) continue;
      for (let j: number = 0; j < placed.length; j++) {
        if (m.related[i]![j]! || mine[j]) continue;
        if (among !== undefined && !among.obstacles.has(placed[j]!.bone))
          continue;
        out.push(i, j);
      }
    }
    const built: IArmPairs = {
      bones: placed.map(
        (p: IAutoMovieMotionHumanColliders.IPlaced): AutoMovieHumanoidBone =>
          p.bone,
      ),
      pairs: Int32Array.from(out),
    };

    // A model's placements list one order of bones, so one list per key
    // serves it; any other order is filtered anew, never kept.
    if (list !== undefined) return built.pairs;
    lists.set(key, built);
    list = built;
  }
  if (seen === undefined) sides[side] = list;
  return list.pairs;
}

/*
 * Whether a placement lists exactly these bones, in this order.
 */
function sameBones(
  bones: readonly AutoMovieHumanoidBone[],
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): boolean {
  if (bones.length !== placed.length) return false;
  for (let i: number = 0; i < bones.length; i++)
    if (bones[i] !== placed[i]!.bone) return false;
  return true;
}

/*
 * The pairs an arm reading visits, by model, obstacle set (`EVERY` without
 * `among`) and arm with its read segments.
 */
const ARM_PAIRS: WeakMap<
  object,
  WeakMap<object, Map<string, IArmPairs>>
> = new WeakMap();

/*
 * The key of a reading without `among`.
 */
const EVERY: object = {};

/*
 * The pairs an arm reading visits, by model and `among` record (`EVERY`
 * without one): the lookup of every reading after an `among` record's first.
 */
const ARM_BY_AMONG: WeakMap<
  object,
  WeakMap<object, Partial<Record<AutoMovieHumanSide, IArmPairs>>>
> = new WeakMap();

/*
 * One arm's listed pairs and the bone order they were listed for.
 */
interface IArmPairs {
  bones: readonly AutoMovieHumanoidBone[];
  pairs: Int32Array;
}

/*
 * The declared contacts of a person with their own body, as pair keys and
 * spans.
 */
function exemptions(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanAuditExemption[] {
  const out: IAutoMovieMotionHumanAuditExemption[] = [];
  for (const window of AutoMovieMotionHumanAuditMotion.windows(motion, subject)) {
    const support: typeof window.contact.support = window.contact.support;
    if (support.kind !== "person" || support.subject !== subject) continue;

    // An arm's segment declared lying on a segment of the same person: read
    // only beyond the skin's give (`AutoMovieEngineFilmTolerance.SELF`).
    const destination: ReturnType<typeof personContactSupport> =
      personContactSupport(support);
    if (destination.type === "bone") {
      out.push({
        from: window.from,
        to: window.to,
        pairs: [
          AutoMovieMotionHumanAuditTangle.unordered(
            window.contact.part as AutoMovieHumanoidBone,
            destination.bone,
          ),
        ],
        depth: AutoMovieEngineFilmTolerance.SELF,
      });
      continue;
    }
    const part: string = window.contact.part;
    if (part !== "leftHand" && part !== "rightHand") continue;
    const touched: AutoMovieHumanoidBone =
      body.surfaces.regions[destination.region].bone;
    const pairs: string[] = [];
    for (const bone of body.skeleton.bones as IAutoMovieBone[])
      if (AutoMovieMotionHumanAuditTangleModel.group(bone.bone) === part)
        pairs.push(
          AutoMovieMotionHumanAuditTangle.unordered(bone.bone, touched),
        );
    out.push({ from: window.from, to: window.to, pairs });
  }
  return out;
}
