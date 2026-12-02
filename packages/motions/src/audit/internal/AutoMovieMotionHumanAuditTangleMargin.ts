import type { IAutoMovieMotionHumanAuditExemption } from "./IAutoMovieMotionHumanAuditExemption";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangleModel } from "./AutoMovieMotionHumanAuditTangleModel";
import { prepareMotionHumanAuditDepths } from "./prepareMotionHumanAuditDepths";
import {
  prepareHumanLinkCertificateClearance,
  prepareHumanLinkCertificatePair,
  prepareHumanLinkCertificateSegment,
} from "../../posture/internal/humanLinkCertificateClearance";

/*
 * What lets the penetration audits (`AutoMovieMotionHumanAuditTangle` of one
 * body, `AutoMovieMotionHumanAuditPartner` of two) leave a pair of segments
 * unread at the grid instants a reading certifies, by conservative advancement
 * (`advanceGrid`): a pair's margin, how far its depth can still grow
 * before a reading of it could change the audit's record, and each segment's
 * travel, how far any point of it can move between two grid instants.
 *
 * A probe's depth in a segment, zero outside, is the distance to the segment's
 * surface from inside, so it grows no faster than the probe and the segment's
 * surface move toward each other. Its room
 * (`prepareMotionHumanAuditDepths`), the most over the segment's
 * shapes of a bounding sphere's radius less the probe's distance from its
 * centre, bounds the depth from above and moves no faster either. So a probe
 * read at depth `d` with room `r` lies, an instant later, no deeper than the
 * lesser of `d` and `r` plus the two segments' travel between the instants; a
 * pair whose every probe stays at or below the depth the audit has already
 * recorded for it adds nothing there, which is the margin. A pair whose
 * bounding spheres do not meet is not read at all, and its spheres stay apart
 * while the two segments travel less than the gap between them (each sphere's
 * centre lies within its segment's extent), so that gap is its margin. The
 * travel of a segment between two neighbouring grid instants is the distance
 * its origin moved plus its extent (`IPart.extent`) times the chord of the
 * angle it turned (a rigid motion moves a point `x` from the origin by the
 * origin's move plus `(R2 - R1) x`, whose length is at most `2 sin(angle / 2)
 *
 * |x|`); summed over the steps between two instants it bounds how far any of
 *
 * Its points moved between them, by the triangle inequality. The poses are the
 * motion's own on its grid, read anyway by the audit, so the bound is measured,
 * never estimated.
 */
export namespace AutoMovieMotionHumanAuditTangleMargin {
  /*
   * A nanometre, metres: below it a depth is the rounding of the two frames,
   * and no pair is recorded.
   */
  export const NANOMETRE: number = 1e-9;

  /*
   * Every pair of segments of one placed pose of a body that pass into each
   * other beyond their reference depths, each once with the deeper direction:
   * the reading of `AutoMovieMotionHumanAuditTangle.pose`.
   *
   * A caller that certifies pairs across the instants of a motion passes
   * `due`: a pair whose index (`i * parts + j`, `i < j`) is not due is not
   * read. Every pair read gives a reading: with `apart`, the gap between its
   * bounding spheres, which is its margin, when they do not meet; otherwise
   * with its base (the least of its two directions' `own` bases and its
   * `exact` base) and the depth it read, the greatest of its probes' excess
   * both ways and its exact excess, less any allowance, whether or not it
   * passed into the other. The pair's record is the greatest such depth above
   * the nanometre.
   * Parameter m: The body's model.
   * Parameter exempt: The declared contacts not to read, or to read only beyond
   * a depth.
   * Returns: The reader on the body's placed segments, with whether each of the
   * exempt contacts holds there, and the certifying caller's gate, every pair
   * within reach read when absent: the readings, each with its pair where it
   * passes, `a` the segment whose probe lies deeper, with `seconds` zero.
   */
  export function prepareWithin(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    exempt: readonly IAutoMovieMotionHumanAuditExemption[],
  ): (
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    holds: readonly boolean[],
    due?: Due,
  ) => IReading[] {
    const count: number = m.parts.length;
    const centred: readonly Centre[] = m.parts.map(
      AutoMovieMotionHumanAuditTangleModel.prepareCentre,
    );
    const targeted: readonly Depths[] = m.parts.map(
      (part: IAutoMovieMotionHumanAuditTangleModel.IPart): Depths =>
        prepareMotionHumanAuditDepths(part.shapes),
    );
    const links: (
      | ReturnType<typeof prepareHumanLinkCertificateSegment>
      | undefined
    )[] = [];
    const pairs: IWithinPair[] = [];
    for (let i: number = 0; i < count; i++)
      for (let j: number = i + 1; j < count; j++) {
        if (m.related[i]![j]!) continue;
        const a: IAutoMovieMotionHumanAuditTangleModel.IPart = m.parts[i]!;
        const b: IAutoMovieMotionHumanAuditTangleModel.IPart = m.parts[j]!;
        pairs.push({
          i,
          j,
          index: i * count + j,
          reach: a.radius + b.radius,
          contacts: exempt.flatMap(
            (
              e: IAutoMovieMotionHumanAuditExemption,
              place: number,
            ): IWithinContact[] =>
              e.pairs.some(
                ([one, other]: IAutoMovieMotionHumanAuditExemption.Pair): boolean =>
                  (one === a.bone && other === b.bone) ||
                  (one === b.bone && other === a.bone),
              )
                ? [{ place, depth: e.depth }]
                : [],
          ),
          forward: prepareOwn(m, i, j),
          backward: prepareOwn(m, j, i),
          exact: prepareExact(m, i, j),
          clearance: prepareHumanLinkCertificatePair(
            (links[i] ??= prepareHumanLinkCertificateSegment(a)),
            (links[j] ??= prepareHumanLinkCertificateSegment(b)),
          ),
        });
      }
    return (
      placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
      holds: readonly boolean[],
      due?: Due,
    ): IReading[] => {
      const out: IReading[] = [];
      const centres: IAutoMovieVector3[] = placed.map(
        (
          p: IAutoMovieMotionHumanColliders.IPlaced,
          i: number,
        ): IAutoMovieVector3 => centred[i]!(p),
      );
      for (const pair of pairs) {
        const { i, j, index, reach }: IWithinPair = pair;
        if (due !== undefined && !due(index)) continue;

        // Two segments whose bounding spheres are apart are not read, and
        // their spheres stay apart while the two travel less than the gap
        // (each centre lies within the segment's extent), so the gap itself
        // is the margin.
        const apart: number = AutoMovieEngineVector3.distance(
          centres[i]!,
          centres[j]!,
        );
        if (apart >= reach) {
          out.push({ index, base: apart - reach, apart: true, depth: 0 });
          continue;
        }
        const contacts: readonly IWithinContact[] = pair.contacts.filter(
          (contact: IWithinContact): boolean => holds[contact.place]!,
        );
        if (
          contacts.some(
            (contact: IWithinContact): boolean => contact.depth === undefined,
          )
        )
          continue;

        // Two segments their link pair's certificate shows apart hold no
        // probe of either inside the other, and none enters while the two
        // travel less than that clearance (`prepareHumanLinkCertificateClearance`),
        // so it is the pair's margin as the spheres' gap is.
        const clear: number = pair.clearance(placed[i]!, placed[j]!);
        if (clear > 0) {
          out.push({ index, base: clear, apart: true, depth: 0 });
          continue;
        }
        const forward: IOwnResult = pair.forward(
          placed[i]!,
          targeted[j]!(placed[j]!),
        );
        const backward: IOwnResult = pair.backward(
          placed[j]!,
          targeted[i]!(placed[i]!),
        );
        // The probes screen the pair; its two segments' exact convex depth is
        // read wherever they do, so a face passing between corners is not
        // undercounted (`prepareExact`).
        const whole: IOwnResult = pair.exact(placed[i]!, placed[j]!);
        const depth: number =
          Math.max(forward.excess, backward.excess, whole.excess) -
          Math.max(
            0,
            ...contacts.map(
              (contact: IWithinContact): number => contact.depth ?? 0,
            ),
          );
        out.push({
          index,
          base: Math.min(forward.base, backward.base, whole.base),
          apart: false,
          depth,
          ...(depth > NANOMETRE
            ? {
                pair: {
                  a: placed[forward.excess >= backward.excess ? i : j]!.bone,
                  b: placed[forward.excess >= backward.excess ? j : i]!.bone,
                  depth,
                  time: 0,
                },
              }
            : {}),
        });
      }
      return out;
    };
  }

  /*
   * What one pair of segments read at an instant.
   */
  export interface IReading {
    /*
     * The pair's index.
     */
    index: number;

    /*
     * How far the two can travel, beyond the depth recorded for the pair, before
     * it can add to its record, metres.
     */
    base: number;

    /*
     * Whether the two are apart, the base then their gap alone.
     */
    apart: boolean;

    /*
     * The depth it read, metres.
     */
    depth: number;

    /*
     * The pair, where its depth passes the nanometre.
     */
    pair?: IAutoMovieMotionHumanAuditTangle.IPair;
  }

  /*
   * Whether a pair is read at the instant, by its index.
   */
  export type Due = (index: number) => boolean;

  /*
   * Every segment of one placed body that passes into a segment of another, at
   * its full depth: the reading of `AutoMovieMotionHumanAuditTangle.across` on
   * segments already placed.
   *
   * A caller that certifies pairs across the instants of a motion
   * (`AutoMovieMotionHumanAuditPartner`) passes `due`
   * (`prepareEnteringReadings`).
   * Parameter m: The model of the body whose probes are read.
   * Parameter o: The model of the body they are read against.
   * Returns: The reader on the two bodies' placed segments, with the gate of the
   * pairs, every pair within reach read when absent: the pairs, `a` of the
   * first body in `b` of the other, with `seconds` zero.
   */
  export function prepareEntering(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    o: IAutoMovieMotionHumanAuditTangleModel.IModel,
  ): (
    mine: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    theirs: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    due?: Due,
  ) => IAutoMovieMotionHumanAuditTangle.IPair[] {
    const frame: EnteringFrame = prepareEnteringFrame(m);
    const other: EnteringFrame = prepareEnteringFrame(o);
    const readings: (
      from: IEnteringFrame,
      to: IEnteringFrame,
      due?: Due,
    ) => IReading[] = prepareEnteringReadings(m, o);
    return (
      mine: readonly IAutoMovieMotionHumanColliders.IPlaced[],
      theirs: readonly IAutoMovieMotionHumanColliders.IPlaced[],
      due?: Due,
    ): IAutoMovieMotionHumanAuditTangle.IPair[] =>
      readings(frame(mine), other(theirs), due).flatMap(
        ({ pair }: IReading): IAutoMovieMotionHumanAuditTangle.IPair[] =>
          pair === undefined ? [] : [pair],
      );
  }

  /* A placed body and its bounds for cross-body queries. */
  export interface IEnteringFrame {
    readonly placed: readonly IAutoMovieMotionHumanColliders.IPlaced[];
    readonly centres: readonly IAutoMovieVector3[];
  }

  /* One placement of a body and its bounds. */
  export type EnteringFrame = (
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ) => IEnteringFrame;

  /*
   * Compute bounds once per placement, as FCL computes an object's world AABB
   * in CollisionObject::computeAABB and reuses it through getAABB.
   */
  export function prepareEnteringFrame(
    model: IAutoMovieMotionHumanAuditTangleModel.IModel,
  ): EnteringFrame {
    const centred: readonly Centre[] = model.parts.map(
      AutoMovieMotionHumanAuditTangleModel.prepareCentre,
    );
    return (
      placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    ): IEnteringFrame => ({
      placed,
      centres: placed.map(
        (
          p: IAutoMovieMotionHumanColliders.IPlaced,
          i: number,
        ): IAutoMovieVector3 => centred[i]!(p),
      ),
    });
  }

  /*
   * Read the due pairs of two frames in their original order. A pair's index is
   * `i * other's parts + j`; one that is not `due` is not read, and every pair
   * read gives a reading as `prepareWithin` does, its base being
   * `prepareAcross`'s.
   */
  export function prepareEnteringReadings(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    o: IAutoMovieMotionHumanAuditTangleModel.IModel,
  ): (from: IEnteringFrame, to: IEnteringFrame, due?: Due) => IReading[] {
    const targeted: readonly Depths[] = o.parts.map(
      (part: IAutoMovieMotionHumanAuditTangleModel.IPart): Depths =>
        prepareMotionHumanAuditDepths(part.shapes),
    );
    if (m.parts.length === 0 || targeted.length === 0)
      return (): IReading[] => [];
    const sources = m.parts.map(prepareHumanLinkCertificateSegment);
    const targets = o.parts.map(prepareHumanLinkCertificateSegment);
    const pairs: readonly EnteringPair[] = m.parts.flatMap(
      (
        _: IAutoMovieMotionHumanAuditTangleModel.IPart,
        i: number,
      ): EnteringPair[] =>
        targeted.map(
          (target: Depths, j: number): EnteringPair =>
            prepareEnteringPairWith(
              m,
              i,
              o,
              j,
              target,
              prepareHumanLinkCertificatePair(sources[i]!, targets[j]!),
            ),
        ),
    );
    return (
      from: IEnteringFrame,
      to: IEnteringFrame,
      due?: Due,
    ): IReading[] => {
      const out: IReading[] = [];
      for (let index: number = 0; index < pairs.length; ++index)
        if (due === undefined || due(index)) out.push(pairs[index]!(from, to));
      return out;
    };
  }

  /* The reading of one pair of two frames. */
  export type EnteringPair = (
    from: IEnteringFrame,
    to: IEnteringFrame,
  ) => IReading;

  /*
   * Read an addressed pair directly, like Bullet's contactPairTest. The
   * sphere and link certificates and the probe depth are shared with the grid.
   */
  export function prepareEnteringPair(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    i: number,
    o: IAutoMovieMotionHumanAuditTangleModel.IModel,
    j: number,
    target: Depths,
  ): EnteringPair {
    return prepareEnteringPairWith(
      m,
      i,
      o,
      j,
      target,
      prepareHumanLinkCertificateClearance(m.parts[i]!, o.parts[j]!),
    );
  }

  function prepareEnteringPairWith(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    i: number,
    o: IAutoMovieMotionHumanAuditTangleModel.IModel,
    j: number,
    target: Depths,
    clearance: Clearance,
  ): EnteringPair {
    const index: number = i * o.parts.length + j;
    const a: IAutoMovieMotionHumanAuditTangleModel.IPart = m.parts[i]!;
    const b: IAutoMovieMotionHumanAuditTangleModel.IPart = o.parts[j]!;
    const reach: number = a.radius + b.radius;
    const across: (
      mine: IAutoMovieMotionHumanColliders.IPlaced,
      target: AutoMovieMotionHumanAuditTangleModel.Target,
    ) => IAcrossResult = prepareAcross(a.probes);
    return (from: IEnteringFrame, to: IEnteringFrame): IReading => {
      const apart: number = AutoMovieEngineVector3.distance(
        from.centres[i]!,
        to.centres[j]!,
      );
      if (apart >= reach)
        return { index, base: apart - reach, apart: true, depth: 0 };
      const mine: IAutoMovieMotionHumanColliders.IPlaced = from.placed[i]!;
      const clear: number = clearance(mine, to.placed[j]!);
      if (clear > 0) return { index, base: clear, apart: true, depth: 0 };
      const { depth, base }: IAcrossResult = across(
        mine,
        target(to.placed[j]!),
      );
      return {
        index,
        base,
        apart: false,
        depth,
        ...(depth > NANOMETRE
          ? {
              pair: { a: mine.bone, b: to.placed[j]!.bone, depth, time: 0 },
            }
          : {}),
      };
    };
  }

  /*
   * How deep segment `i`'s probes lie in segment `j` of the same body beyond
   * their reference depths, and how far that can grow before it exceeds a depth
   * already recorded.
   * Parameter m: The body's model.
   * Parameter i: The segment whose probes are read.
   * Parameter j: The segment they are read in.
   * Returns: The reader, at segment `i`'s placement and segment `j`'s depths at
   * the same pose (`AutoMovieMotionHumanAuditTangleModel.prepareBeyond`), of
   * `excess`, the model's excess of the pair, metres, zero when no probe lies
   * deeper than its reference; `base`, metres, such that while the two segments
   * travel less than `base + K` the excess stays at or below any `K` of zero or
   * more.
   */
  export function prepareOwn(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    i: number,
    j: number,
  ): (
    placed: IAutoMovieMotionHumanColliders.IPlaced,
    target: AutoMovieMotionHumanAuditTangleModel.Target,
  ) => IOwnResult {
    const count: number = m.parts[i]!.probes.length;
    const beyond: (
      placed: IAutoMovieMotionHumanColliders.IPlaced,
      target: AutoMovieMotionHumanAuditTangleModel.Target,
      room?: Float64Array,
    ) => Float64Array = AutoMovieMotionHumanAuditTangleModel.prepareBeyond(
      m,
      i,
      j,
    );
    const reference: Float64Array =
      AutoMovieMotionHumanAuditTangleModel.reference(m, i, j);
    return (
      placed: IAutoMovieMotionHumanColliders.IPlaced,
      target: AutoMovieMotionHumanAuditTangleModel.Target,
    ): IOwnResult => {
      const room: Float64Array = new Float64Array(count);
      const over: Float64Array = beyond(placed, target, room);
      let excess: number = 0;
      let grows: number = -Infinity;
      for (let k: number = 0; k < over.length; k++) {
        excess = Math.max(excess, over[k]!);

        // How far above its reference the probe can be read now: its excess,
        // and never above its room less the reference.
        grows = Math.max(grows, Math.min(over[k]!, room[k]! - reference[k]!));
      }
      return { excess, base: -grows };
    };
  }

  /*
   * How deep segments `i` and `j` of one body pass into each other by their
   * exact convex depth beyond its reference, and how far that can grow before
   * it exceeds a depth already recorded.
   *
   * Probes at the shapes' corners and along the bones read a convex shape's
   * face passing between another's corners short (a chest face through a
   * forearm read 1.0 mm by its corners and 8.3 mm exactly). The exact depth is
   * the engine's least signed distance over the two segments' shapes
   * (`AutoMovieEnginePhysics.shapePairContact`: exact apart, the deepest wire
   * of either inside the other when they overlap). Its reference is the deeper
   * of the two reference postures' exact depths, read once per pair and body
   * (`reference`); a pair deeper than `AutoMovieEngineFilmTolerance.SELF`
   * there is one volume by its build, as its corners are, and is left to its
   * bone-axis probes. The depth grows no faster than the two segments travel,
   * so its excess stays at or below `K` while they travel less than the signed
   * distance plus the reference plus `K`.
   * Parameter m: The body's model.
   * Parameter i: One segment.
   * Parameter j: The other.
   * Returns: The reader at the two segments' placements of `excess`, metres, the
   * exact depth less its reference, negative when shallower; `base`, metres,
   * its travel margin; `-Infinity` and `Infinity` for a pair left to its
   * probes.
   */
  export function prepareExact(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    i: number,
    j: number,
  ): (
    a: IAutoMovieMotionHumanColliders.IPlaced,
    b: IAutoMovieMotionHumanColliders.IPlaced,
  ) => IOwnResult {
    const signed: SignedDistance = prepareSignedDistance(m.rest[i]!, m.rest[j]!);
    const depth: number = Math.max(
      0,
      -signed(m.rest[i]!.pose, m.rest[j]!.pose),
      -signed(m.stance[i]!.pose, m.stance[j]!.pose),
    );
    const reference: number =
      depth > AutoMovieEngineFilmTolerance.SELF ? Infinity : depth;
    if (reference === Infinity)
      return (): IOwnResult => ({ excess: -Infinity, base: Infinity });
    return (
      a: IAutoMovieMotionHumanColliders.IPlaced,
      b: IAutoMovieMotionHumanColliders.IPlaced,
    ): IOwnResult => {
      const distance: number = signed(a.pose, b.pose);
      return { excess: -distance - reference, base: distance + reference };
    };
  }

  /*
   * How deep segment `i` of one body's probes lie in a segment of another body,
   * which shares no reference with it, and how far that can grow before it
   * exceeds a depth already recorded.
   * Parameter probes: Segment `i`'s probes, in its frame.
   * Returns: The reader, at segment `i` as placed and the other segment's depths
   * at the same pose, of `depth`, metres, the deepest probe, zero outside;
   * `base`, metres, such that while the two segments travel less than `base +
   * K` the depth stays at or below any `K` of zero or more.
   */
  export function prepareAcross(
    probes: readonly IAutoMovieVector3[],
  ): (
    mine: IAutoMovieMotionHumanColliders.IPlaced,
    target: AutoMovieMotionHumanAuditTangleModel.Target,
  ) => IAcrossResult {
    return (
      mine: IAutoMovieMotionHumanColliders.IPlaced,
      target: AutoMovieMotionHumanAuditTangleModel.Target,
    ): IAcrossResult => {
      const room: Float64Array = new Float64Array(probes.length);
      const depths: Float64Array = target(probes, mine, room);
      let depth: number = 0;
      let grows: number = -Infinity;
      for (let k: number = 0; k < depths.length; k++) {
        depth = Math.max(depth, depths[k]!);
        grows = Math.max(grows, Math.min(depths[k]!, room[k]!));
      }
      return { depth, base: -grows };
    };
  }

  /*
   * How far any point of each segment of a body moved from a motion's first
   * grid instant to each later one, at most.
   * Parameter m: The body's model.
   * Returns: The reader on the body's placed segments at each grid instant, in
   * grid order: per instant, per segment, metres: the sum over the grid steps
   * before it of the segment's travel over that step; zero at the first
   * instant. Between instants `a < b` a segment's points moved no more than
   * its value at `b` less its value at `a`.
   */
  export function prepareTravel(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  ): (
    frames: readonly (readonly IAutoMovieMotionHumanColliders.IPlaced[])[],
  ) => Float64Array[] {
    const extents: readonly number[] = m.parts.map(
      (part: IAutoMovieMotionHumanAuditTangleModel.IPart): number =>
        part.extent,
    );
    return (
      frames: readonly (readonly IAutoMovieMotionHumanColliders.IPlaced[])[],
    ): Float64Array[] => {
      const out: Float64Array[] = [];
      for (let k: number = 0; k < frames.length; k++) {
        const sum: Float64Array = new Float64Array(extents.length);
        if (k > 0) {
          const before: Float64Array = out[k - 1]!;
          for (let s: number = 0; s < extents.length; s++) {
            const a: IAutoMovieMotionHumanColliders.IPlaced = frames[k - 1]![s]!;
            const b: IAutoMovieMotionHumanColliders.IPlaced = frames[k]![s]!;
            const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
              b.pose.rotation,
              AutoMovieEngineQuaternion.inverse(a.pose.rotation),
            );
            sum[s] =
              before[s]! +
              AutoMovieEngineVector3.distance(a.pose.position, b.pose.position) +
              2 * Math.hypot(turn.x, turn.y, turn.z) * extents[s]!;
          }
        }
        out.push(sum);
      }
      return out;
    };
  }
}

/*
 * A pair of one body's segments that are neither one part nor joined.
 */
interface IWithinPair {
  /*
   * One segment.
   */
  i: number;

  /*
   * The other, after it.
   */
  j: number;

  /*
   * The pair's index.
   */
  index: number;

  /*
   * The distance of their centres at which their bounding spheres meet.
   */
  reach: number;

  /*
   * The declared contacts that name the pair.
   */
  contacts: readonly IWithinContact[];

  /*
   * The first's probes in the second.
   */
  forward: ReturnType<typeof AutoMovieMotionHumanAuditTangleMargin.prepareOwn>;

  /*
   * How far apart their link certificate shows them.
   */
  clearance: Clearance;

  /*
   * The second's probes in the first.
   */
  backward: ReturnType<typeof AutoMovieMotionHumanAuditTangleMargin.prepareOwn>;

  /*
   * Their exact convex depth.
   */
  exact: ReturnType<typeof AutoMovieMotionHumanAuditTangleMargin.prepareExact>;
}

/*
 * A declared contact of a pair.
 */
interface IWithinContact {
  /*
   * Its place among the declared contacts.
   */
  place: number;

  /*
   * The depth it allows; absent when the pair is not read.
   */
  depth: number | undefined;
}

/*
 * A segment's bounding-sphere centre at its placement.
 */
type Centre = ReturnType<
  typeof AutoMovieMotionHumanAuditTangleModel.prepareCentre
>;

/*
 * A segment's depth reader by its placement.
 */
type Depths = ReturnType<typeof prepareMotionHumanAuditDepths>;

/* A link certificate read at two placed segments. */
type Clearance = ReturnType<typeof prepareHumanLinkCertificatePair>;

/*
 * The least signed distance between two placed segments' shapes, metres:
 * positive apart, the negated depth of the deepest wire inside the other when
 * they overlap (`AutoMovieEnginePhysics.shapePairContact`).
 */
function prepareSignedDistance(
  a: IAutoMovieMotionHumanColliders.IPlaced,
  b: IAutoMovieMotionHumanColliders.IPlaced,
): SignedDistance {
  const contacts: ReturnType<
    typeof AutoMovieEnginePhysics.prepareShapePairContact
  >[] = a.shapes.flatMap(
    (
      sa: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
    ): ReturnType<typeof AutoMovieEnginePhysics.prepareShapePairContact>[] =>
      b.shapes.map(
        (
          sb: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
        ): ReturnType<typeof AutoMovieEnginePhysics.prepareShapePairContact> =>
          AutoMovieEnginePhysics.prepareShapePairContact(sa, sb),
      ),
  );
  return (
    poseA: IAutoMovieRigidTransform,
    poseB: IAutoMovieRigidTransform,
  ): number => {
    let least: number = Infinity;
    for (const contact of contacts)
      least = Math.min(least, contact(poseA, poseB).distance);
    return least;
  };
}

/*
 * The reader of two segments' least signed distance at their poses.
 */
type SignedDistance = (
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
) => number;

/*
 * The record of `IAcrossResult`'s site.
 */
type IAcrossResult = { depth: number; base: number };

/*
 * The record of `IOwnResult`'s site.
 */
type IOwnResult = { excess: number; base: number };

