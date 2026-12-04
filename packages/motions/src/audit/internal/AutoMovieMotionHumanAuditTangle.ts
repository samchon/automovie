import {
  AutoMovieEngineBoneIndex,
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
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { personContactSupport } from "../../internal/law/personContactSupport";
import { prepareHumanColliderPlacement } from "../../internal/collider-placement/prepareHumanColliderPlacement";
import { prepareHumanAuditWindowHold } from "../../internal/floor-contact-audit/prepareHumanAuditWindowHold";
import { readHumanAuditContactWindows } from "../../internal/floor-contact-audit/readHumanAuditContactWindows";
import { readHumanAuditSampleTimes } from "../../internal/motion-audit-timing/readHumanAuditSampleTimes";
import { AutoMovieMotionHumanAuditTangleMargin } from "./AutoMovieMotionHumanAuditTangleMargin";
import { AutoMovieMotionHumanAuditTangleModel } from "./AutoMovieMotionHumanAuditTangleModel";
import type { IAutoMovieMotionHumanAuditExemption } from "./IAutoMovieMotionHumanAuditExemption";
import { prepareMotionHumanAuditDepths } from "../../internal/collider-audit/prepareMotionHumanAuditDepths";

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
   * (`preparePose` at each instant, each pair keeping its deepest, first instant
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
    const exempt: IAutoMovieMotionHumanAuditExemption[] = exemptions(
      motion,
      subject,
      body,
    );
    const pairs: IAutoMovieMotionHumanAuditTangle.IPair[] = [];
    const times: number[] = readHumanAuditSampleTimes(
      0,
      motion.end,
      rate,
    );

    // Every instant's placed segments and each segment's travel to it, so a
    // pair read at an instant is next read at the first instant its margin
    // does not certify (`advanceGrid`); `due` holds that instant
    // per pair, by the pair's index.
    const place: ReturnType<typeof prepareHumanColliderPlacement> =
      prepareHumanColliderPlacement(body);
    const bonesAt: ReturnType<IAutoMovieMotionHumanAuditMotion["bones"]> =
      motion.bones(subject);
    const frames: IAutoMovieMotionHumanColliders.IPlaced[][] = times.map(
      (t: number): IAutoMovieMotionHumanColliders.IPlaced[] =>
        place(bonesAt(t)),
    );
    const travelled: Float64Array[] =
      AutoMovieMotionHumanAuditTangleMargin.prepareTravel(m)(frames);
    const within: ReturnType<
      typeof AutoMovieMotionHumanAuditTangleMargin.prepareWithin
    > = AutoMovieMotionHumanAuditTangleMargin.prepareWithin(m, exempt);
    const count: number = m.parts.length;

    // Each pair's record, by its index: the instant it is next due, the place
    // among those kept (-1 for none), the greatest depth it read (or the
    // nanometre a first record must pass), and its advance over the grid,
    // whose bound is how far its two segments can have moved.
    const records: IPairRecord[] = Array.from(
      { length: count * count },
      (_: unknown, index: number): IPairRecord => {
        const i: number = Math.floor(index / count);
        const j: number = index % count;
        return {
          due: 0,
          kept: -1,
          recorded: AutoMovieMotionHumanAuditTangleMargin.NANOMETRE,
          advance: AutoMovieEngineSchedule.prepareAdvanceGrid(
            times.length - 1,
            (from: number, to: number): number =>
              travelled[to]![i]! -
              travelled[from]![i]! +
              (travelled[to]![j]! - travelled[from]![j]!),
          ),
        };
      },
    );
    for (let k: number = 0; k < times.length; k++) {
      const t: number = times[k]!;
      for (const { index, base, apart, depth, pair } of within(
        frames[k]!,
        exempt.map((e: IAutoMovieMotionHumanAuditExemption): boolean =>
          e.holds(t),
        ),
        (index: number): boolean => k >= records[index]!.due,
      )) {
        // A pair read here cannot add to its record while both segments
        // travel less than its base plus the depth recorded for it (the
        // nanometre a depth must pass to be recorded at all, before any);
        // a pressed allowance only lowers what is read, so it is left
        // out. A pair whose bounding spheres were apart is not read
        // before the two travel the gap between them.
        const record: IPairRecord = records[index]!;
        record.recorded = Math.max(record.recorded, depth);
        record.due = record.advance(
          k,
          apart ? base : base + record.recorded,
        );
        if (pair === undefined) continue;
        if (record.kept < 0) {
          record.kept = pairs.length;
          pairs.push({ ...pair, time: t });
        } else if (pair.depth > pairs[record.kept]!.depth)
          pairs[record.kept] = { ...pair, time: t };
      }
    }
    pairs.sort(
      (
        x: IAutoMovieMotionHumanAuditTangle.IPair,
        y: IAutoMovieMotionHumanAuditTangle.IPair,
      ): number => y.depth - x.depth,
    );
    return {
      worst:
        pairs.length === 0
          ? { value: 0, time: 0, where: "none" }
          : {
              value: pairs[0]!.depth,
              time: pairs[0]!.time,
              where: `${pairs[0]!.a} in ${pairs[0]!.b}`,
            },
      pairs,
    };
  }

  /*
   * Every pair of segments that pass into each other in one pose.
   * Parameter body: The body.
   * Parameter exempt: The declared contacts not to read, or to read only beyond a
   * depth.
   * Returns: The reader of the pairs on the body's displayed bones, each once,
   * with the deeper direction.
   */
  export function preparePose(
    body: IAutoMovieMotionHumanBody,
    exempt: readonly IAutoMovieMotionHumanAuditExemption[] = [],
  ): (
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieMotionHumanAuditTangle.IPair[] {
    const within: ReturnType<
      typeof AutoMovieMotionHumanAuditTangleMargin.prepareWithin
    > = AutoMovieMotionHumanAuditTangleMargin.prepareWithin(
      body.tangle,
      exempt,
    );
    const holds: readonly boolean[] = exempt.map((): boolean => true);
    const place: ReturnType<typeof prepareHumanColliderPlacement> =
      prepareHumanColliderPlacement(body);
    return (
      bones: IAutoMovieResolvedBones,
    ): IAutoMovieMotionHumanAuditTangle.IPair[] =>
      within(place(bones), holds).flatMap(
        ({
          pair,
        }: AutoMovieMotionHumanAuditTangleMargin.IReading): IAutoMovieMotionHumanAuditTangle.IPair[] =>
          pair === undefined ? [] : [pair],
      );
  }

  /*
   * Every segment of one body that passes into a segment of another body in one
   * pose. Two bodies share no joint and no rest pose, so every pair is read at
   * its full depth.
   * Parameter body: The body whose probes are read.
   * Parameter other: The body they are read against.
   * Returns: The reader of the pairs on the two bodies' displayed bones, `a` of
   * `body` in `b` of `other`, with `seconds` zero.
   */
  export function prepareAcross(
    body: IAutoMovieMotionHumanBody,
    other: IAutoMovieMotionHumanBody,
  ): (
    bones: IAutoMovieResolvedBones,
    otherBones: IAutoMovieResolvedBones,
  ) => IAutoMovieMotionHumanAuditTangle.IPair[] {
    const entering: ReturnType<
      typeof AutoMovieMotionHumanAuditTangleMargin.prepareEntering
    > = AutoMovieMotionHumanAuditTangleMargin.prepareEntering(
      body.tangle,
      other.tangle,
    );
    const place: ReturnType<typeof prepareHumanColliderPlacement> =
      prepareHumanColliderPlacement(body);
    const placeOther: ReturnType<typeof prepareHumanColliderPlacement> =
      prepareHumanColliderPlacement(other);
    return (
      bones: IAutoMovieResolvedBones,
      otherBones: IAutoMovieResolvedBones,
    ): IAutoMovieMotionHumanAuditTangle.IPair[] =>
      entering(place(bones), placeOther(otherBones));
  }

  /*
   * How far one arm's segments (the upper arm, the forearm, the hand and its
   * fingers) pass into the rest of the same body beyond their reference depths,
   * as degrees of turn at the shoulder: each probe's excess depth over its
   * distance from the shoulder joint. The reading the tangle audit makes of the
   * arm, in the unit a range of motion overshoot has, so a law that keeps an
   * arm clear keeps it clear by this audit's measure.
   * Parameter body: The body.
   * Parameter side: The arm.
   * Parameter among: Which of the arm's segments are read, against which of the
   * body's, and the depth past the reference each probe is allowed
   * (`IAmong`); every segment of the arm against the rest of the body, with
   * none allowed, when absent.
   * Returns: The reader on the body's posed bones, their placement in the
   * profile's order, made there when absent, and a monotone predicate for an
   * optional lower-bound decision, every part scored for the maximum when
   * absent: degrees; 0 when no probe of the arm lies deeper than at rest or in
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
  export function prepareArm(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    among?: IAutoMovieMotionHumanAuditTangle.IAmong,
  ): (
    bones: IAutoMovieResolvedBones,
    placed?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    exceeded?: (degrees: number) => boolean,
  ) => number {
    const allowance: number = among?.allowance ?? 0;
    const m: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
    const upper: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm;

    // The pairs the reading visits, in the order it visits them.
    const pairs: readonly IArmPair[] = armPairs(m, side, among);
    const place: ReturnType<typeof prepareHumanColliderPlacement> =
      prepareHumanColliderPlacement(body);
    return (
      bones: IAutoMovieResolvedBones,
      placement?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
      exceeded?: (degrees: number) => boolean,
    ): number => {
      const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
        placement ?? place(bones);
      const shoulder: IAutoMovieVector3 = bones[upper]!.worldPosition;

      // A positive depth measures and clamps its lever.
      function lever(part: number, probe: IAutoMovieVector3): number {
        const { position, rotation }: IAutoMovieRigidTransform =
          placed[part]!.pose;
        return Math.max(
          1e-3,
          AutoMovieEngineVector3.distance(
            AutoMovieEngineVector3.add(
              position,
              AutoMovieEngineQuaternion.rotateVector(rotation, probe),
            ),
            shoulder,
          ),
        );
      }
      // Each placed part's depths, staged once for this placement on the first
      // pair that reads them.
      const staged: (ReturnType<IArmPart["depths"]> | undefined)[] = [];
      function depthsOf(
        part: IArmPart,
        k: number,
      ): ReturnType<IArmPart["depths"]> {
        return (staged[k] ??= part.depths(placed[k]!));
      }
      let worst: number = 0;
      for (const pair of pairs) {
        const { i, j, mine, theirs }: IArmPair = pair;
        if (
          AutoMovieEngineVector3.distance(
            mine.centre(placed[i]!),
            theirs.centre(placed[j]!),
          ) >= pair.reach
        )
          continue;
        const over: Float64Array = pair.over(placed[i]!, depthsOf(theirs, j));
        for (let k: number = 0; k < over.length; k++) {
          const excess: number = over[k]! - allowance;
          if (excess <= 0) continue;
          const radius: number = lever(i, mine.probes[k]!);
          worst = Math.max(worst, ((excess / radius) * 180) / Math.PI);
          if (exceeded?.(worst)) return worst;
        }

        // The other part's probes inside the arm's part: a corner of the
        // belly lying in the forearm is the same tangle read from the other
        // side, and `preparePose` takes the deeper of the two, so an arm is
        // clear only when neither direction reads a depth.
        const under: Float64Array = pair.under(placed[j]!, depthsOf(mine, i));
        for (let k: number = 0; k < under.length; k++) {
          const excess: number = under[k]! - allowance;
          if (excess <= 0) continue;
          const radius: number = lever(j, theirs.probes[k]!);
          worst = Math.max(worst, ((excess / radius) * 180) / Math.PI);
          if (exceeded?.(worst)) return worst;
        }
      }
      return worst;
    };
  }
}

/*
 * One pair's record over the grid: the instant it is next due, its place among
 * those kept (-1 for none), the greatest depth it read (or the nanometre a
 * first record must pass) and its advance over the grid.
 */
interface IPairRecord {
  due: number;
  kept: number;
  recorded: number;
  advance: (at: number, margin: number) => number;
}

/*
 * A part the arm's reading places.
 */
interface IArmPart {
  /*
   * Its probes, in its frame.
   */
  probes: readonly IAutoMovieVector3[];

  /*
   * Its bounding sphere's centre as placed.
   */
  centre: ReturnType<typeof AutoMovieMotionHumanAuditTangleModel.prepareCentre>;

  /*
   * Its depths as placed.
   */
  depths: ReturnType<typeof prepareMotionHumanAuditDepths>;
}

/*
 * A segment of the arm and one of the rest of the body it is read against.
 */
interface IArmPair {
  /*
   * The arm's segment.
   */
  i: number;

  /*
   * The body's segment.
   */
  j: number;

  /*
   * The distance of their centres at which their bounding spheres meet.
   */
  reach: number;

  /*
   * The arm's part.
   */
  mine: IArmPart;

  /*
   * The body's part.
   */
  theirs: IArmPart;

  /*
   * The arm's probes in the body's segment.
   */
  over: ReturnType<typeof AutoMovieMotionHumanAuditTangleModel.prepareBeyond>;

  /*
   * The body's probes in the arm's segment.
   */
  under: ReturnType<typeof AutoMovieMotionHumanAuditTangleModel.prepareBeyond>;
}

/*
 * The (arm segment, body segment) pairs `AutoMovieMotionHumanAuditTangle.prepareArm`
 * reads, in the order it reads them: each of the arm's segments that `among`
 * names, against each segment of the rest of the body it names that is neither
 * the same part nor joined to it.
 *
 * They depend only on the model, the arm and the bones `among` names, so they
 * are filtered once for those, as Bullet filters a pair once when it enters the
 * overlapping pair cache and dispatches only the pairs kept there
 * (`btHashedOverlappingPairCache::addOverlappingPair`, bullet3 d3afe76,
 * src/BulletCollision/BroadphaseCollision/btOverlappingPairCache.h:123).
 */
function armPairs(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  side: AutoMovieHumanSide,
  among: IAutoMovieMotionHumanAuditTangle.IAmong | undefined,
): IArmPair[] {
  const mine: readonly boolean[] =
    side === "left" ? m.arms.left : m.arms.right;
  // The arm's parts and the body's that the reading may pair, by their places.
  const arm: (IArmPart | undefined)[] = [];
  const rest: (IArmPart | undefined)[] = [];
  for (let k: number = 0; k < m.parts.length; k++) {
    const part: IAutoMovieMotionHumanAuditTangleModel.IPart = m.parts[k]!;
    if (
      among !== undefined &&
      !(mine[k] ? among.segments : among.obstacles).includes(part.bone)
    )
      continue;
    (mine[k] ? arm : rest)[k] = {
      probes: part.probes,
      centre: AutoMovieMotionHumanAuditTangleModel.prepareCentre(part),
      depths: prepareMotionHumanAuditDepths(part.shapes),
    };
  }
  const out: IArmPair[] = [];
  for (let i: number = 0; i < arm.length; i++) {
    const a: IArmPart | undefined = arm[i];
    if (a === undefined) continue;
    for (let j: number = 0; j < rest.length; j++) {
      const b: IArmPart | undefined = rest[j];
      if (b === undefined || m.related[i]![j]!) continue;
      out.push({
        i,
        j,
        reach: m.parts[i]!.radius + m.parts[j]!.radius,
        mine: a,
        theirs: b,
        over: AutoMovieMotionHumanAuditTangleModel.prepareBeyond(m, i, j),
        under: AutoMovieMotionHumanAuditTangleModel.prepareBeyond(m, j, i),
      });
    }
  }
  return out;
}

/*
 * The declared contacts of a person with their own body, as bone pairs and
 * spans.
 */
function exemptions(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanAuditExemption[] {
  const out: IAutoMovieMotionHumanAuditExemption[] = [];
  for (const window of readHumanAuditContactWindows(
    motion,
    subject,
  )) {
    const support: typeof window.contact.support = window.contact.support;
    if (support.kind !== "person" || support.subject !== subject) continue;

    // An arm's segment declared lying on a segment of the same person: read
    // only beyond the skin's give (`AutoMovieEngineFilmTolerance.SELF`).
    const destination: ReturnType<typeof personContactSupport> =
      personContactSupport(support);
    if (destination.type === "bone") {
      out.push({
        holds: prepareHumanAuditWindowHold(motion, window),
        pairs: [
          [window.contact.part as AutoMovieHumanoidBone, destination.bone],
        ],
        depth: AutoMovieEngineFilmTolerance.SELF,
      });
      continue;
    }
    const part: string = window.contact.part;
    if (part !== "leftHand" && part !== "rightHand") continue;
    const touched: AutoMovieHumanoidBone =
      body.surfaces.regions[destination.region].bone;
    const pairs: IAutoMovieMotionHumanAuditExemption.Pair[] = [];
    for (const bone of body.skeleton.bones as IAutoMovieBone[])
      if (AutoMovieMotionHumanAuditTangleModel.group(bone.bone) === part)
        pairs.push([bone.bone, touched]);
    out.push({
      holds: prepareHumanAuditWindowHold(motion, window),
      pairs,
    });
  }
  return out;
}
