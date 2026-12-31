import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieRigSolidGround,
  IAutoMovieStagedBound,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionBounding } from "../../services/AutoMovieKinematicsMotionBounding";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { prepareScalarCurveGroupReader } from "../least-work/prepareScalarCurveGroupReader";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { clipInterval } from "../staged-answers/clipInterval";
import { BOUND_ROUNDING } from "./BOUND_ROUNDING";
import type { IBoundChain } from "./IBoundChain";
import type { IEnclosedSection } from "./IEnclosedSection";
import type { IMotionJump } from "./IMotionJump";
import type { ISolidSize } from "./ISolidSize";
import { MotionBox } from "./MotionBox";
import type { ReportFinding } from "./ReportFinding";
import { boundGround } from "./boundGround";
import { chainBodies } from "./chainBodies";
import { encloseSection } from "./encloseSection";
import { heldSpans } from "./heldSpans";
import { leapLoose } from "./leapLoose";
import { longestImage } from "./longestImage";
import { matrixSize } from "./matrixSize";
import { measureSolid } from "./measureSolid";
import { placeBody } from "./placeBody";
import { pointsAt } from "./pointsAt";
import { stagedFinding } from "./stagedFinding";
import type { unrollCurve } from "./unrollCurve";

const { readStagedCurve } = AutoMovieGeometryCubicPieceOperations;

const PRODUCER: string = "AutoMovieKinematicsMotionBounding.bound";

const DEGREE: number = 180 / Math.PI;

/** Cached per-link measured solid sizes and all terrain grounds within one caller's lifetime. */
type IMeasuredLinkCache = Map<
  IAutoMovieResolvedRig,
  Map<
    number,
    {
      readonly sizes: readonly ISolidSize[];
      readonly grounds: readonly IAutoMovieRigSolidGround[];
    }
  >
>;

/** The origin of a link, which is bounded as a solid of no size. */
const ORIGIN: ISolidSize = {
  points: new Float64Array(3),
  radius: 0,
  disc: null,
  lever: 0,
  arm: 0,
};

/**
 * Bound bodies of a motion over an interval, section by section between the knots on their
 * ways. A body without a bound has no entry, since nobody may take a guess for one.
 *
 * When `boxesOnly` is true and `askedLinks` is provided, sweeps, derivative bounds, knot cuts,
 * solid measurements and box enclosures are restricted to the exact queried links and their
 * ancestor/carrier dependency closure.
 */
export function boundMotion(
  { motion, interval: stated, bodies, links }: AutoMovieKinematicsMotionBounding.IProps,
  boxesOnly: boolean = false,
  askedLinks?: ReadonlyMap<number, ReadonlySet<number>>,
  measuredCache?: IMeasuredLinkCache,
): IAutoMovieStagingResult<readonly IAutoMovieStagedBound[], readonly IAutoMovieStagedBound[]> {
  const errors: StagedFinding[] = [];
  let scratch: ContinuityBuffers | undefined;
  const report: ReportFinding = (finding) => {
    errors.push(stagedFinding(PRODUCER, finding));
  };
  const interval: IAutoMovieMotionInterval = clipInterval(
    stated,
    motion.interval,
  );
  if (interval !== stated)
    report({
      kind: "range", segments: ["interval"], value: [stated.start, stated.end], expected: `An interval inside ${motion.interval.start} to ${motion.interval.end} s`,
      reason: `The motion has no movement over the whole time from ${stated.start} to ${stated.end} s. It is bounded from ${interval.start} to ${interval.end} s.`, fix: "Ask inside the seconds of the motion.",
    });
  const recent: unrollCurve.IRecent = { short: new Map() };
  const named: readonly number[] = bodies
    ? Array.from(bodies)
    : Array.from(motion.bodies.keys());
  const asked: readonly number[] = named.filter((body) =>
    pointsAt(body, motion.bodies.length),
  );
  named.forEach((body, index) => {
    if (!pointsAt(body, motion.bodies.length))
      report({
        kind: "reference", segments: ["bodies", index], value: body, expected: `The number of one of ${motion.bodies.length} bodies`,
        reason: `The motion has no body with the number ${body}.`, fix: "Name a body that the motion has.",
      });
  });

  const spansOf = heldSpans(motion, interval);
  const bounds: readonly IAutoMovieStagedBound[] = asked.flatMap((body) => {
    const { id, rig, loose } = motion.bodies[body]!;
    const spans = spansOf(body);
    if (!spans.length) return [];
    const requestedSet: ReadonlySet<number> | undefined =
      boxesOnly && askedLinks !== undefined ? askedLinks.get(body) : undefined;
    if (boxesOnly && askedLinks !== undefined && (requestedSet === undefined || requestedSet.size === 0))
      return [];
    const requestedList: readonly number[] | undefined = requestedSet === undefined
      ? undefined
      : Array.from(requestedSet).filter((link) => link >= 0 && link < rig.links.length).sort((a, b) => a - b);
    if (requestedList !== undefined && requestedList.length === 0) return [];
    const requestedInt32: Int32Array | undefined =
      requestedList === undefined ? undefined : Int32Array.from(requestedList);
    const { sizes, grounds } = measureLinks(rig, requestedSet, measuredCache);
    const boxes: readonly MotionBox[] = rig.links.map(() => new MotionBox());
    const free: MotionBox = new MotionBox();
    for (const [link, ground] of grounds)
      boxes[link]!.join(boundGround(ground.ground));
    let isBounded: boolean = true;
    // The section before, whose end is compared with the next begin. A body that was away begins anew.
    let last: { readonly end: number; readonly rates: IEnclosedSection["rates"] } | null = null;
    const jumps: IMotionJump[] = [];
    for (let s: number = 0; s < spans.length; ++s) {
      const span = spans[s]!;
      let chain: readonly IBoundChain[] = chainBodies(motion, span, recent);
      let lastActiveCoords: Int32Array | undefined;
      if (requestedList !== undefined) {
        const tailIndex: number = chain.length - 1;
        const tail: IBoundChain = chain[tailIndex]!;
        const partedSet: ReadonlySet<number> | null = tail.curves.parted?.length
          ? new Set(tail.curves.parted.map(({ link }) => link))
          : null;
        const closureSet: Set<number> = new Set();
        for (let i: number = 0; i < requestedList.length; ++i) {
          for (
            let at: number = requestedList[i]!;
            at >= 0 && !closureSet.has(at);
            at = rig.links[at]!.parent
          ) {
            closureSet.add(at);
            if (partedSet?.has(at)) break;
          }
        }
        const closure: readonly number[] = Array.from(closureSet).sort((a, b) => a - b);
        const coords: number[] = [];
        for (let i: number = 0; i < closure.length; ++i) {
          const { first, count } = rig.links[closure[i]!]!;
          if (first < 0) continue;
          for (let c: number = first; c < first + count; ++c) coords.push(c);
        }
        lastActiveCoords = Int32Array.from(coords);
        chain = tailIndex === 0
          ? [{ ...tail, links: closure }]
          : [...chain.slice(0, tailIndex), { ...tail, links: closure }];
      }
      const cuts: readonly number[] = cutChain(chain, span.interval);
      const sectionCount: number = cuts.length - 1;
      const placeAt = prepareChainPlacer(chain, requestedInt32, lastActiveCoords);
      let prevEndSweep: AutoMovieKinematicsTreeSweep.ISweep | undefined;
      for (let index: number = 0; index < sectionCount; ++index) {
        const begin: number = cuts[index]!;
        const nextEnd: number = cuts[index + 1]!;
        const beginsOverride: AutoMovieKinematicsTreeSweep.ISweep | undefined =
          index > 0 && prevEndSweep !== undefined && isContinuousAt(chain, begin, scratch ??= [
            new Float64Array(4), new Float64Array(4), new Float64Array(4), new Float64Array(4),
          ])
            ? prevEndSweep
            : undefined;
        const { failed, rates, endSweep }: IEnclosedSection = encloseSection(
          chain, loose, sizes, { start: begin, end: nextEnd },
          // Between two sections a knot is read from inside on both of its sides.
          [index === 0 ? span.sides[0] : "right", index === sectionCount - 1 ? span.sides[1] : "left"], boxes, free,
          undefined, boxesOnly, beginsOverride,
          requestedList, requestedInt32, lastActiveCoords, placeAt,
        );
        prevEndSweep = failed ? undefined : endSweep;
        if (
          !boxesOnly && !failed && last?.end === begin && interval.start < interval.end
        ) {
          const { rates: before } = last;
          const nRates: number = rates.length;
          const changes: Float64Array[] = new Array<Float64Array>(nRates);
          for (let link: number = 0; link < nRates; ++link) {
            const next: Float64Array = rates[link]![0];
            const prev: Float64Array = before[link]![1];
            const diff: Float64Array = new Float64Array(next.length);
            for (let at: number = 0; at < next.length; ++at)
              diff[at] = next[at]! - prev[at]!;
            changes[link] = diff;
          }
          jumps.push({ second: begin, changes });
        }
        last = boxesOnly || failed ? null : { end: nextEnd, rates };
        if (failed) {
          isBounded = false;
          report({
            kind: "undecided", segments: ["interval"], value: [failed.start, failed.end], expected: `An attitude of ${id} and of what holds it that stays away from a length of 0`,
            reason: `The turning speed of ${id} has no bound from ${failed.start} to ${failed.end} s.`, fix: "Compile the motion again, or join its attitudes by shorter pieces.",
          });
        }
      }
    }
    if (!isBounded) return [];
    const write = (link: number, box: MotionBox): IAutoMovieStagedBound => ({
      body, link, interval, least: box.corner("least"), most: box.corner("most"), speed: box.speed, turn: DEGREE * box.turn,
      acceleration: box.acceleration, spin: DEGREE * box.spin, leap: box.leap,
    });
    if (requestedList !== undefined)
      return requestedList.map((link) => write(link, boxes[link]!));
    if (!boxesOnly) {
      for (let link: number = 0; link < boxes.length; ++link) {
        const box: MotionBox = boxes[link]!;
        const linkSizes: readonly ISolidSize[] = sizes[link]!;
        let leap: number = 0;
        for (let j: number = 0; j < jumps.length; ++j) {
          const change: Float64Array = jumps[j]!.changes[link]!;
          const size: number = matrixSize(change);
          let best: number = -Infinity;
          for (let k: number = 0; k < linkSizes.length; ++k) {
            const img: number = longestImage(linkSizes[k]!, change, size);
            if (img > best) best = img;
          }
          leap += best;
        }
        box.leap = (1 + BOUND_ROUNDING) * leap;
      }
      free.leap = (1 + BOUND_ROUNDING) * leapLoose(loose, jumps, interval, free.speed);
    }
    const whole: MotionBox = new MotionBox();
    for (const box of [...boxes, free]) whole.join(box);
    return [write(-1, whole), ...(links ? boxes.map((box, link) => write(link, box)) : [])];
  });
  return answerWith(bounds, errors);
}

const EMPTY_SIZES: readonly ISolidSize[] = [];

/**
 * Prepare a per-span chain placer that shares per-link scratch buffers and grouped scalar curve
 * readers across all section endpoints and halvings of one span.
 */
function prepareChainPlacer(
  chain: readonly IBoundChain[],
  lastSweepLinks?: Int32Array,
  lastActiveCoords?: Int32Array,
): (second: number, side: "left" | "right") => AutoMovieKinematicsTreeSweep.ISweep {
  const lastIndex: number = chain.length - 1;
  const entries = chain.map(({ rig, curves }, index) => {
    const next: IBoundChain | undefined = chain[index + 1];
    const isLast: boolean = index === lastIndex;
    const links: Int32Array | undefined = next
      ? Int32Array.of(next.curves.link)
      : lastSweepLinks;
    const width: number = rig.coordinates.length;
    const size: number = width + 7 * (1 + (curves.parted?.length ?? 0));
    const activeIndices: number[] = [];
    const activeCurves: IAutoMovieStagedCurve[] = [];
    if (isLast && lastActiveCoords !== undefined) {
      for (let i: number = 0; i < lastActiveCoords.length; ++i) {
        const coord: number = lastActiveCoords[i]!;
        const curve: IAutoMovieStagedCurve | null = curves.coordinates[coord]!;
        if (curve !== null) {
          activeIndices.push(coord);
          activeCurves.push(curve);
        }
      }
    } else if (links !== undefined) {
      const visited: Uint8Array = new Uint8Array(rig.links.length);
      for (let i: number = 0; i < links.length; ++i) {
        for (
          let at: number = links[i]!;
          at >= 0 && !visited[at];
          at = rig.links[at]!.parent
        ) {
          visited[at] = 1;
          const { first, count } = rig.links[at]!;
          if (first < 0) continue;
          for (let c: number = first; c < first + count; ++c) {
            const curve: IAutoMovieStagedCurve | null = curves.coordinates[c]!;
            if (curve !== null) {
              activeIndices.push(c);
              activeCurves.push(curve);
            }
          }
        }
      }
    } else {
      for (let c: number = 0; c < curves.coordinates.length; ++c) {
        const curve: IAutoMovieStagedCurve | null = curves.coordinates[c]!;
        if (curve !== null) {
          activeIndices.push(c);
          activeCurves.push(curve);
        }
      }
    }
    return {
      rig,
      curves,
      links,
      scratchValues: new Float64Array(size),
      scratchRates: new Float64Array(size),
      readCoords: prepareScalarCurveGroupReader(activeIndices, activeCurves),
    };
  });

  return (second, side) => {
    let holder: AutoMovieKinematicsTreeSweep.ISweep | null = null;
    for (let i: number = 0; i < entries.length; ++i) {
      const entry = entries[i]!;
      holder = placeBody(
        entry.rig,
        entry.curves,
        second,
        side,
        true,
        holder,
        entry.scratchValues,
        entry.scratchRates,
        entry.links,
        undefined,
        entry.readCoords,
      );
    }
    return holder!;
  };
}

/** The solids of each link, its origin with them, and the grounds that stand in the world. */
function measureLinks(
  rig: IAutoMovieResolvedRig,
  only?: ReadonlySet<number>,
  cache?: IMeasuredLinkCache,
): { readonly sizes: readonly (readonly ISolidSize[])[]; readonly grounds: readonly (readonly [link: number, ground: IAutoMovieRigSolidGround])[] } {
  const { rig: raw, links } = rig;
  let rigCache = cache?.get(rig);
  let byId: ReadonlyMap<string, (typeof raw.links)[number]> | undefined;
  const sizes: (readonly ISolidSize[])[] = new Array(links.length);
  const grounds: (readonly [link: number, ground: IAutoMovieRigSolidGround])[] = [];
  for (let linkIndex: number = 0; linkIndex < links.length; ++linkIndex) {
    if (only !== undefined && !only.has(linkIndex)) {
      sizes[linkIndex] = EMPTY_SIZES;
      continue;
    }
    const cached = rigCache?.get(linkIndex);
    if (cached !== undefined) {
      sizes[linkIndex] = cached.sizes;
      for (let g: number = 0; g < cached.grounds.length; ++g)
        grounds.push([linkIndex, cached.grounds[g]!]);
      continue;
    }
    if (byId === undefined)
      byId = new Map(raw.links.map((one) => [one.id, one]));
    const link = byId.get(links[linkIndex]!.id)!;
    let extraTravel: number = 0;
    if (link.forms?.length) {
      for (const form of link.forms) {
        let sum: number = 0;
        for (const row of form.rows) sum += row.travel;
        if (sum > extraTravel) extraTravel = sum;
      }
    }
    const linkGrounds: IAutoMovieRigSolidGround[] = [];
    const measuredList: ISolidSize[] = [ORIGIN];
    for (const solid of link.solids) {
      if (solid.kind === "terrain") {
        linkGrounds.push(solid);
        grounds.push([linkIndex, solid]);
        continue;
      }
      const measured: ISolidSize = measureSolid(solid);
      if (extraTravel > 0) {
        measuredList.push({
          ...measured,
          radius: measured.radius + extraTravel,
          lever: measured.lever + extraTravel,
          arm: measured.arm + extraTravel,
        });
      } else {
        measuredList.push(measured);
      }
    }
    sizes[linkIndex] = measuredList;
    if (cache !== undefined) {
      if (rigCache === undefined) {
        rigCache = new Map();
        cache.set(rig, rigCache);
      }
      rigCache.set(linkIndex, { sizes: measuredList, grounds: linkGrounds });
    }
  }
  return { sizes, grounds };
}

/** Both ends of an interval and between them the knots of all curves that move the last body of a chain. */
function cutChain(
  chain: readonly IBoundChain[],
  { start, end }: IAutoMovieMotionInterval,
): readonly number[] {
  if (start === end) return [start, end];
  const raw: number[] = [];
  const collectTimes = (times: Float64Array | undefined): void => {
    if (times === undefined) return;
    for (let i: number = 0; i < times.length; ++i) {
      const second: number = times[i]!;
      if (second > start && second < end) raw.push(second);
    }
  };
  for (let c: number = 0; c < chain.length; ++c) {
    const { rig, curves: { place, attitude, coordinates, parted }, links } = chain[c]!;
    collectTimes(place?.times);
    collectTimes(attitude?.times);
    // A link that came off follows curves of its own, whose knots no root and no joint needs to share.
    if (parted !== undefined)
      for (const one of parted) {
        if (!links.includes(one.link)) continue;
        collectTimes(one.place.times);
        collectTimes(one.attitude.times);
      }
    for (let i: number = 0; i < links.length; ++i) {
      const { first, count } = rig.links[links[i]!]!;
      if (first < 0) continue;
      for (let j: number = first; j < first + count; ++j)
        collectTimes(coordinates[j]?.times);
    }
  }
  if (raw.length === 0) return [start, end];
  raw.sort((a: number, b: number): number => a - b);
  const out: number[] = [start];
  let prev: number = start;
  for (let i: number = 0; i < raw.length; ++i) {
    const second: number = raw[i]!;
    if (second !== prev) {
      out.push(second);
      prev = second;
    }
  }
  out.push(end);
  return out;
}

/** Whether `second` appears in `times` (strictly or at an endpoint). */
function hasKnot(times: Float64Array, second: number): boolean {
  let low: number = 0;
  let high: number = times.length - 1;
  while (low <= high) {
    const mid: number = (low + high) >>> 1;
    const value: number = times[mid]!;
    if (value === second) return true;
    if (value < second) low = mid + 1;
    else high = mid - 1;
  }
  return false;
}

type ContinuityBuffers = readonly [Float64Array, Float64Array, Float64Array, Float64Array];

/** Whether a curve has bit-for-bit identical values and rates on both sides of `second`. */
function isCurveContinuousAt(
  curve: IAutoMovieStagedCurve | null | undefined,
  second: number,
  scratch: ContinuityBuffers,
): boolean {
  if (!curve) return true;
  if (curve.repeats !== undefined) return false;
  if (!hasKnot(curve.times, second)) return true;
  const [left, right, leftRate, rightRate] = scratch;
  readStagedCurve(curve, second, "left", left, leftRate, 0);
  readStagedCurve(curve, second, "right", right, rightRate, 0);
  for (let i: number = 0; i < curve.width; ++i) {
    if (
      !Object.is(left[i], right[i]) ||
      !Object.is(leftRate[i], rightRate[i])
    )
      return false;
  }
  return true;
}

/**
 * Whether every curve read by `placeLast` in `chain` along its active `links` has identical
 * values and rates on `"left"` and `"right"` at `second`, so the previous section's end sweep
 * equals the next section's begin sweep bit-for-bit.
 */
function isContinuousAt(chain: readonly IBoundChain[], second: number, scratch: ContinuityBuffers): boolean {
  for (let c: number = 0; c < chain.length; ++c) {
    const { rig, curves, links } = chain[c]!;
    if (
      !isCurveContinuousAt(curves.place, second, scratch) ||
      !isCurveContinuousAt(curves.attitude, second, scratch)
    )
      return false;
    const coords = curves.coordinates;
    for (let i: number = 0; i < links.length; ++i) {
      const { first, count } = rig.links[links[i]!]!;
      if (first < 0) continue;
      for (let j: number = first; j < first + count; ++j)
        if (!isCurveContinuousAt(coords[j], second, scratch)) return false;
    }
    const parted = curves.parted;
    if (parted !== undefined) {
      for (let i: number = 0; i < parted.length; ++i) {
        const one = parted[i]!;
        if (!links.includes(one.link)) continue;
        if (
          !isCurveContinuousAt(one.place, second, scratch) ||
          !isCurveContinuousAt(one.attitude, second, scratch)
        )
          return false;
      }
    }
  }
  return true;
}
