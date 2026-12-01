import type { IAutoMovieMotionHumanAuditExemption } from "./IAutoMovieMotionHumanAuditExemption";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangleModel } from "./AutoMovieMotionHumanAuditTangleModel";
import { prepareMotionHumanAuditDepths } from "./prepareMotionHumanAuditDepths";
import { humanLinkCertificateClearance } from "../../posture/internal/humanLinkCertificateClearance";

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
   * `read`: a pair whose index (`i * parts + j`, `i < j`) is not `due` is not
   * read, and every pair read is `heard`: with `apart`, the gap between its
   * bounding spheres, which is its margin, when they do not meet; otherwise
   * with its base (the least of its two directions' `own` bases and its
   * `exact` base) and the depth it read, the greatest of its probes' excess
   * both ways and its exact excess, less any allowance, whether or not it
   * passed into the other. The pair's record is the greatest such depth above
   * the nanometre.
   * Parameter m: The body's model.
   * Parameter placed: The body's placed segments.
   * Parameter skip: Unordered pair keys not to read.
   * Parameter pressed: Unordered pair keys read only beyond a depth, metres.
   * Parameter key: The unordered pair key
   * (`AutoMovieMotionHumanAuditTangle.unordered`).
   * Parameter read: The certifying caller's gate and listener; every pair within
   * reach is read when absent.
   * Returns: The pairs, `a` the segment whose probe lies deeper, with `seconds`
   * zero.
   */
  export function within(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    exempt: readonly IAutoMovieMotionHumanAuditExemption[],
    key: (a: AutoMovieHumanoidBone, b: AutoMovieHumanoidBone) => string,
    read?: IWithinRead,
  ): IAutoMovieMotionHumanAuditTangle.IPair[] {
    const out: IAutoMovieMotionHumanAuditTangle.IPair[] = [];
    const centres: IAutoMovieVector3[] = placed.map(
      (
        p: IAutoMovieMotionHumanColliders.IPlaced,
        i: number,
      ): IAutoMovieVector3 =>
        AutoMovieMotionHumanAuditTangleModel.centre(p, m.parts[i]!),
    );

    // Each segment read in is prepared once for this placement.
    const targets: NonNullable<
      Parameters<typeof AutoMovieMotionHumanAuditTangleModel.beyond>[4]
    > = [];
    for (let i: number = 0; i < placed.length; i++)
      for (let j: number = i + 1; j < placed.length; j++) {
        if (m.related[i]![j]!) continue;
        const index: number = i * placed.length + j;
        if (read !== undefined && !read.due(index)) continue;

        // Two segments whose bounding spheres are apart are not read, and
        // their spheres stay apart while the two travel less than the gap
        // (each centre lies within the segment's extent), so the gap itself
        // is the margin.
        const reach: number = m.parts[i]!.radius + m.parts[j]!.radius;
        const apart: number = AutoMovieEngineVector3.distance(
          centres[i]!,
          centres[j]!,
        );
        if (apart >= reach) {
          read?.heard(index, apart - reach, true, 0);
          continue;
        }

        // A pair's key is built only where some contact is declared.
        const contacts: readonly IAutoMovieMotionHumanAuditExemption[] =
          exempt.length === 0
            ? exempt
            : exempt.filter((e: IAutoMovieMotionHumanAuditExemption): boolean =>
                e.pairs.includes(key(placed[i]!.bone, placed[j]!.bone)),
              );
        if (
          contacts.some(
            (e: IAutoMovieMotionHumanAuditExemption): boolean =>
              e.depth === undefined,
          )
        )
          continue;

        // Two segments their link pair's certificate shows apart hold no
        // probe of either inside the other, and none enters while the two
        // travel less than that clearance (`humanLinkCertificateClearance`), so
        // it is the pair's margin as the spheres' gap is.
        const clear: number = humanLinkCertificateClearance(
          placed[i]!,
          m.parts[i]!,
          placed[j]!,
          m.parts[j]!,
        );
        if (clear > 0) {
          read?.heard(index, clear, true, 0);
          continue;
        }
        const forward: IWithinForward = own(m, placed, i, j, targets);
        const backward: IWithinBackward = own(m, placed, j, i, targets);
        // The probes screen the pair; its two segments' exact convex depth is
        // read wherever they do, so a face passing between corners is not
        // undercounted (`exact`).
        const whole: IOwnResult = exact(m, placed, i, j);
        const depth: number =
          Math.max(forward.excess, backward.excess, whole.excess) -
          Math.max(
            0,
            ...contacts.map(
              (e: IAutoMovieMotionHumanAuditExemption): number => e.depth ?? 0,
            ),
          );
        read?.heard(
          index,
          Math.min(forward.base, backward.base, whole.base),
          false,
          depth,
        );
        if (depth > NANOMETRE)
          out.push({
            a: placed[forward.excess >= backward.excess ? i : j]!.bone,
            b: placed[forward.excess >= backward.excess ? j : i]!.bone,
            depth,
            seconds: 0,
          });
      }
    return out;
  }

  /*
   * Every segment of one placed body that passes into a segment of another, at
   * its full depth: the reading of `AutoMovieMotionHumanAuditTangle.across` on
   * segments already placed.
   *
   * A caller that certifies pairs across the instants of a motion
   * (`AutoMovieMotionHumanAuditPartner`) passes `read`: a pair whose index (`i
   *
   * - Other's parts + j`) is not `due`is not read, and every pair read
   *   is`heard`as`within`hears it, its base being`across`'s.
   * Parameter m: The model of the body whose probes are read.
   * Parameter mine: Its placed segments.
   * Parameter o: The model of the body they are read against.
   * Parameter theirs: That body's placed segments.
   * Parameter read: The certifying caller's gate and listener; every pair within
   * reach is read when absent.
   * Returns: The pairs, `a` of the first body in `b` of the other, with
   * `seconds` zero.
   */
  export function entering(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    mine: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    o: IAutoMovieMotionHumanAuditTangleModel.IModel,
    theirs: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    read?: IEnteringRead,
  ): IAutoMovieMotionHumanAuditTangle.IPair[] {
    return enteringPrepared(
      enteringFrame(m, mine),
      enteringFrame(o, theirs),
      read,
    );
  }

  /* A placed body's bounds and lazily prepared depths for cross-body queries. */
  export interface IEnteringFrame {
    readonly model: IAutoMovieMotionHumanAuditTangleModel.IModel;
    readonly placed: readonly IAutoMovieMotionHumanColliders.IPlaced[];
    readonly centres: readonly IAutoMovieVector3[];
    readonly targets: readonly ReturnType<
      typeof prepareMotionHumanAuditDepths
    >[];
  }

  /*
   * Prepare bounds once per placement, as FCL computes an object's world AABB
   * in CollisionObject::computeAABB and reuses it through getAABB. Prepare a
   * segment's depth reader only when a query reaches it.
   */
  export function enteringFrame(
    model: IAutoMovieMotionHumanAuditTangleModel.IModel,
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): IEnteringFrame {
    const centres: IAutoMovieVector3[] = placed.map(
      (
        p: IAutoMovieMotionHumanColliders.IPlaced,
        i: number,
      ): IAutoMovieVector3 =>
        AutoMovieMotionHumanAuditTangleModel.centre(p, model.parts[i]!),
    );
    return {
      model,
      placed,
      centres,
      targets: placed.map(prepareMotionHumanAuditDepths),
    };
  }

  /* Read the due pairs of two prepared frames in their original order. */
  export function enteringPrepared(
    from: IEnteringFrame,
    to: IEnteringFrame,
    read?: IEnteringRead,
  ): IAutoMovieMotionHumanAuditTangle.IPair[] {
    const out: IAutoMovieMotionHumanAuditTangle.IPair[] = [];
    for (let i: number = 0; i < from.placed.length; i++)
      for (let j: number = 0; j < to.placed.length; j++) {
        const index: number = i * to.placed.length + j;
        if (read !== undefined && !read.due(index)) continue;
        const depth: number = enteringPair(from, i, to, j, read);
        if (depth > NANOMETRE)
          out.push({
            a: from.placed[i]!.bone,
            b: to.placed[j]!.bone,
            depth,
            seconds: 0,
          });
      }
    return out;
  }

  /*
   * Read an addressed pair directly, like Bullet's contactPairTest. The
   * sphere and link certificates and the probe depth are shared with the grid.
   */
  export function enteringPair(
    from: IEnteringFrame,
    i: number,
    to: IEnteringFrame,
    j: number,
    read?: IEnteringRead,
  ): number {
    const index: number = i * to.placed.length + j;
    const a: IAutoMovieMotionHumanAuditTangleModel.IPart = from.model.parts[i]!;
    const b: IAutoMovieMotionHumanAuditTangleModel.IPart = to.model.parts[j]!;
    const reach: number = a.radius + b.radius;
    const apart: number = AutoMovieEngineVector3.distance(
      from.centres[i]!,
      to.centres[j]!,
    );
    if (apart >= reach) {
      read?.heard(index, apart - reach, true, 0);
      return 0;
    }
    const mine: IAutoMovieMotionHumanColliders.IPlaced = from.placed[i]!;
    const clear: number = humanLinkCertificateClearance(
      mine,
      a,
      to.placed[j]!,
      b,
    );
    if (clear > 0) {
      read?.heard(index, clear, true, 0);
      return 0;
    }
    const reading: IEnteringReading = across(a.probes, mine, to.targets[j]!);
    read?.heard(index, reading.base, false, reading.depth);
    return reading.depth;
  }

  /*
   * How deep segment `i`'s probes lie in segment `j` of the same body beyond
   * their reference depths, and how far that can grow before it exceeds a depth
   * already recorded.
   * Parameter m: The body's model.
   * Parameter placed: The body's placed segments.
   * Parameter i: The segment whose probes are read.
   * Parameter j: The segment they are read in.
   * Parameter targets: The caller's list of prepared segments for this reading of
   * `placed` (`AutoMovieMotionHumanAuditTangleModel.beyond`).
   * Returns: `excess`, the model's `excess` of the pair, metres, zero when no
   * probe lies deeper than its reference; `base`, metres, such that while the
   * two segments travel less than `base + K` the excess stays at or below any
   * `K` of zero or more.
   */
  export function own(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    i: number,
    j: number,
    targets: Parameters<typeof AutoMovieMotionHumanAuditTangleModel.beyond>[4],
  ): IOwnResult {
    const room: Float64Array = new Float64Array(m.parts[i]!.probes.length);
    const over: Float64Array = AutoMovieMotionHumanAuditTangleModel.beyond(
      m,
      placed,
      i,
      j,
      targets,
      room,
    );
    const reference: Float64Array =
      AutoMovieMotionHumanAuditTangleModel.reference(m, i, j);
    let excess: number = 0;
    let grows: number = -Infinity;
    for (let k: number = 0; k < over.length; k++) {
      excess = Math.max(excess, over[k]!);

      // How far above its reference the probe can be read now: its excess,
      // and never above its room less the reference.
      grows = Math.max(grows, Math.min(over[k]!, room[k]! - reference[k]!));
    }
    return { excess, base: -grows };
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
   * Parameter placed: The body's placed segments.
   * Parameter i: One segment.
   * Parameter j: The other.
   * Returns: `excess`, metres, the exact depth less its reference, negative
   * when shallower; `base`, metres, its travel margin; `-Infinity` and
   * `Infinity` for a pair left to its probes.
   */
  export function exact(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    i: number,
    j: number,
  ): IOwnResult {
    const reference: number = exactReference(m, i, j);
    if (reference === Infinity) return { excess: -Infinity, base: Infinity };
    const distance: number = signedDistance(placed[i]!, placed[j]!);
    return { excess: -distance - reference, base: distance + reference };
  }

  /*
   * How deep segment `i` of one body's probes lie in a segment of another body,
   * which shares no reference with it, and how far that can grow before it
   * exceeds a depth already recorded.
   * Parameter probes: Segment `i`'s probes, in its frame.
   * Parameter mine: Segment `i` as placed.
   * Parameter read: The other segment's prepared depth reader for this pose.
   * Returns: `depth`, metres, the deepest probe, zero outside; `base`, metres,
   * such that while the two segments travel less than `base + K` the depth
   * stays at or below any `K` of zero or more.
   */
  export function across(
    probes: readonly IAutoMovieVector3[],
    mine: IAutoMovieMotionHumanColliders.IPlaced,
    read: ReturnType<typeof prepareMotionHumanAuditDepths>,
  ): IAcrossResult {
    const room: Float64Array = new Float64Array(probes.length);
    const depths: Float64Array = read(probes, mine, room);
    let depth: number = 0;
    let grows: number = -Infinity;
    for (let k: number = 0; k < depths.length; k++) {
      depth = Math.max(depth, depths[k]!);
      grows = Math.max(grows, Math.min(depths[k]!, room[k]!));
    }
    return { depth, base: -grows };
  }

  /*
   * How far any point of each segment of a body moved from a motion's first
   * grid instant to each later one, at most.
   * Parameter m: The body's model.
   * Parameter frames: The body's placed segments at each grid instant, in grid
   * order.
   * Returns: Per instant, per segment, metres: the sum over the grid steps
   * before it of the segment's travel over that step; zero at the first
   * instant. Between instants `a < b` a segment's points moved no more than
   * its value at `b` less its value at `a`.
   */
  export function travel(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    frames: readonly (readonly IAutoMovieMotionHumanColliders.IPlaced[])[],
  ): Float64Array[] {
    const out: Float64Array[] = [];
    for (let k: number = 0; k < frames.length; k++) {
      const sum: Float64Array = new Float64Array(m.parts.length);
      if (k > 0) {
        const before: Float64Array = out[k - 1]!;
        for (let s: number = 0; s < m.parts.length; s++) {
          const a: IAutoMovieMotionHumanColliders.IPlaced = frames[k - 1]![s]!;
          const b: IAutoMovieMotionHumanColliders.IPlaced = frames[k]![s]!;
          const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
            b.pose.rotation,
            AutoMovieEngineQuaternion.inverse(a.pose.rotation),
          );
          sum[s] =
            before[s]! +
            AutoMovieEngineVector3.distance(a.pose.position, b.pose.position) +
            2 * Math.hypot(turn.x, turn.y, turn.z) * m.parts[s]!.extent;
        }
      }
      out.push(sum);
    }
    return out;
  }
}

/*
 * The least signed distance between two placed segments' shapes, metres:
 * positive apart, the negated depth of the deepest wire inside the other when
 * they overlap (`AutoMovieEnginePhysics.shapePairContact`).
 */
function signedDistance(
  a: IAutoMovieMotionHumanColliders.IPlaced,
  b: IAutoMovieMotionHumanColliders.IPlaced,
): number {
  let least: number = Infinity;
  for (const sa of a.shapes)
    for (const sb of b.shapes)
      least = Math.min(
        least,
        AutoMovieEnginePhysics.shapePairContact(a.pose, sa, b.pose, sb)
          .distance,
      );
  return least;
}

/*
 * A pair's exact reference depth, metres: the deeper of its two segments'
 * exact depths in the rest T-pose and the quiet stance, or `Infinity` beyond
 * the skin's give there. Read on a pair's first exact reading and kept per
 * model, a pure function of the model's reference placements.
 */
function exactReference(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  i: number,
  j: number,
): number {
  const n: number = m.parts.length;
  let table: Float64Array | undefined = REFERENCES.get(m);
  if (table === undefined) {
    table = new Float64Array(n * n).fill(-1);
    REFERENCES.set(m, table);
  }
  const index: number = i < j ? i * n + j : j * n + i;
  const known: number = table[index]!;
  if (known >= 0) return known;
  const depth: number = Math.max(
    0,
    -signedDistance(m.rest[i]!, m.rest[j]!),
    -signedDistance(m.stance[i]!, m.stance[j]!),
  );
  const reference: number =
    depth > AutoMovieEngineFilmTolerance.SELF ? Infinity : depth;
  table[index] = reference;
  return reference;
}

/*
 * Each model's exact pair references, filled as pairs are first read; `-1`
 * marks a pair not yet read.
 */
const REFERENCES: WeakMap<
  IAutoMovieMotionHumanAuditTangleModel.IModel,
  Float64Array
> = new WeakMap();

/*
 * The record of `IAcrossResult`'s site.
 */
type IAcrossResult = { depth: number; base: number };

/*
 * The record of `IOwnResult`'s site.
 */
type IOwnResult = { excess: number; base: number };

/*
 * The record of `IEnteringReading`'s site.
 */
type IEnteringReading = { depth: number; base: number };

/*
 * The record of `IEnteringRead`'s site.
 */
type IEnteringRead = {
  due: (index: number) => boolean;
  heard: (index: number, base: number, apart: boolean, depth: number) => void;
};

/*
 * The record of `IWithinBackward`'s site.
 */
type IWithinBackward = { excess: number; base: number };

/*
 * The record of `IWithinForward`'s site.
 */
type IWithinForward = { excess: number; base: number };

/*
 * The record of `IWithinRead`'s site.
 */
type IWithinRead = {
  due: (index: number) => boolean;
  heard: (index: number, base: number, apart: boolean, depth: number) => void;
};
