import type {
  IAutoMovieClip,
  IAutoMovieConstraintViolation,
  IAutoMovieEditPlan,
  IAutoMovieNodeChannel,
  IAutoMovieSampledChannel,
  IAutoMovieSequence,
  IAutoMovieSequenceEntry,
  IAutoMovieShot,
  IAutoMovieTrack,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { normalizeClipTime } from "../../math/internal/normalizeClipTime";
import { AutoMovieEngineResolve } from "../../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineSequence } from "../../resolve/AutoMovieEngineSequence";
import { AutoMovieEngineViolationCollector } from "../../validation/AutoMovieEngineViolationCollector";

/*
 * Check declared prop channels across adjoining plays of the same staged set.
 * Layout admission must already have checked spans, ids and references. Report
 * missing, unreadable or discontinuous samples and differences beyond the
 * stated tolerance on the requirement's path in plan order. The editor marks
 * which props need to match, as in the [Orlando continuity
 * script](https://www.bfi.org.uk/inside-the-archive/features/continuity-script-sally-potters-orlando).
 */
export function checkCutPropContinuity(
  sequence: IAutoMovieSequence,
  requirements: readonly PropRequirement[],
  shotById: (id: string) => IAutoMovieShot,
  out: IAutoMovieViolationCollector,
): void {
  const checks: Check[] = [];
  const boundaryOf = prepareBoundaryLookup();

  // Admit each requirement before sampling its boundary.
  // Queue admission findings so they retain their order among comparison findings.
  for (let index: number = 0; index < requirements.length; index++) {
    const requirement: PropRequirement = requirements[index]!;
    const path: string = `$input.requiredPropContinuity[${index}]`;
    const findings: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const demand: IBoundaryDemand | undefined = compileBoundaryDemand(
      sequence,
      requirement,
      path,
      shotById,
      findings,
    );
    if (demand === undefined)
      checks.push({ type: "violations", violations: findings.items });
    else checks.push({ type: "compare", path, requirement, demand });
  }

  for (const check of checks) {
    if (check.type === "violations") {
      out.items.push(...check.violations);
      continue;
    }
    const { path, requirement, demand }: ICompareCheck = check;
    const { entry, node, component, tolerance }: PropRequirement = requirement;
    const { outgoing, end, incoming, start }: IBoundaryDemand = demand;
    const left: Boundary = boundaryOf(outgoing, end, true);
    const right: Boundary = boundaryOf(incoming, start, false);
    const key: string = AutoMovieEngineResolve.channelKey({
      kind: "node",
      node,
      path: component,
    });
    const leftValue: number[] | undefined = readBoundary(
      left,
      key,
      `outgoing entry ${entry - 1} at ${end}s`,
      path,
      out,
    );
    const rightValue: number[] | undefined = readBoundary(
      right,
      key,
      `incoming entry ${entry} at ${start}s`,
      path,
      out,
    );
    if (leftValue === undefined || rightValue === undefined) continue;

    const distance: number | undefined = channelDistance(
      component,
      leftValue,
      rightValue,
      path,
      out,
    );
    if (distance === undefined) continue;
    if (distance > tolerance)
      out.push(
        "range",
        path,
        `prop "${node}" ${component} changes by ${distance} across entries ${entry - 1} and ${entry}; tolerance is ${tolerance}`,
        distance,
        distance - tolerance,
      );
  }
}

/*
 * One declared prop-channel requirement.
 */
type PropRequirement = NonNullable<
  IAutoMovieEditPlan["requiredPropContinuity"]
>[number];

/*
 * One boundary sample, or the sampling fault that prevented it.
 */
type Boundary = IBoundarySample | IBoundaryFault;

interface IBoundarySample {
  success: true;
  places: ReadonlyMap<string, number>;
  channels: readonly (IAutoMovieSampledChannel | undefined)[];
  discontinuities?: readonly boolean[];
}

interface IBoundaryFault {
  success: false;
  fault: string;
}

/*
 * A hard cut's two shot-local reads, shared by every valid requirement on it.
 */
interface IBoundaryDemand {
  /*
   * Object clips from the shot leaving the cut.
   */
  outgoing: readonly IAutoMovieClip[];

  /*
   * Shot-local end of the outgoing play, in seconds.
   */
  end: number;

  /*
   * Object clips from the shot entering the cut.
   */
  incoming: readonly IAutoMovieClip[];

  /*
   * Shot-local start of the incoming play, in seconds.
   */
  start: number;
}

/*
 * One plan item in original order, ready to compare or report.
 */
type Check = ICompareCheck | IViolationsCheck;

interface ICompareCheck {
  type: "compare";
  path: string;
  requirement: PropRequirement;
  demand: IBoundaryDemand;
}

interface IViolationsCheck {
  type: "violations";
  violations: IAutoMovieConstraintViolation[];
}

/*
 * Validate one requirement and bind the two source times and clip lists it asks
 * to sample.
 */
function compileBoundaryDemand(
  sequence: IAutoMovieSequence,
  requirement: PropRequirement,
  path: string,
  shotById: (id: string) => IAutoMovieShot,
  out: IAutoMovieViolationCollector,
): IBoundaryDemand | undefined {
  const { entry, component, tolerance }: PropRequirement = requirement;
  if (entry < 1 || entry >= sequence.shots.length)
    out.push(
      "range",
      `${path}.entry`,
      "incoming entry must be an integer indexing a play after the first",
      entry,
    );
  out.range(
    `${path}.tolerance`,
    tolerance,
    0,
    component === "rotation" ? Math.PI : Infinity,
    "prop continuity tolerance",
  );
  if (out.items.length > 0) return undefined;

  const before: IAutoMovieSequenceEntry = sequence.shots[entry - 1]!;
  const after: IAutoMovieSequenceEntry = sequence.shots[entry]!;
  if (after.transition !== null) {
    out.push(
      "type",
      `${path}.entry`,
      "prop continuity requires a hard cut into the addressed entry",
      entry,
    );
    return undefined;
  }
  const beforeShot: IAutoMovieShot = shotById(before.shot);
  const afterShot: IAutoMovieShot = shotById(after.shot);
  if (beforeShot.scene !== afterShot.scene) {
    out.push(
      "type",
      `${path}.entry`,
      "prop continuity requires both shots to reference the same staged scene",
      entry,
    );
    return undefined;
  }

  return {
    outgoing: beforeShot.objectMotions,
    end:
      before.exactSourceEnd ??
      (before.trim === null
        ? beforeShot.duration
        : before.trim.start + before.trim.duration),
    incoming: afterShot.objectMotions,
    start: after.trim?.start ?? 0,
  };
}

/*
 * One edit shares clip admission by source, inclusive samples by source time
 * and the left-limit check by outgoing source time.
 */
function prepareBoundaryLookup(): (
  clips: readonly IAutoMovieClip[],
  time: number,
  outgoing: boolean,
) => Boundary {
  const sources: Map<readonly IAutoMovieClip[], ReadBoundary> = new Map();
  return (clips, time, outgoing): Boundary => {
    let read: ReadBoundary | undefined = sources.get(clips);
    if (read === undefined) {
      read = prepareBoundary(clips);
      sources.set(clips, read);
    }
    return read(time, outgoing);
  };
}

type ReadBoundary = (time: number, outgoing: boolean) => Boundary;

function prepareBoundary(clips: readonly IAutoMovieClip[]): ReadBoundary {
  try {
    const objects: AutoMovieEngineSequence.ISampleClipSequence =
      AutoMovieEngineSequence.prepareSampleClipSequence(clips);
    const places: Map<string, number> = new Map(
      objects.keys.map((key, place) => [key, place]),
    );
    const sources = clips.map((clip) => ({
      clip,
      mirror:
        clip.loop === "mirror" && clip.duration > 0
          ? normalizeClipTime.prepareMirrorClipTime(clip.duration)
          : undefined,
      tracks: clip.tracks.map((track) => ({
        track,
        place: places.get(AutoMovieEngineResolve.channelKey(track.channel))!,
      })),
    }));
    const samples: Map<number, Boundary> = new Map();
    const left: Map<number, Boundary> = new Map();
    return (time, outgoing): Boundary => {
      let boundary: Boundary | undefined = samples.get(time);
      if (boundary === undefined) {
        try {
          boundary = { success: true, places, channels: objects.sample(time) };
        } catch (error) {
          boundary = boundaryFault(error);
        }
        samples.set(time, boundary);
      }
      if (!outgoing || !boundary.success) return boundary;
      const known: Boundary | undefined = left.get(time);
      if (known !== undefined) return known;
      // Playback grants authority to the latest first key, breaking ties by
      // later clip order. Only that track can make the inclusive sample unsafe.
      const starts: number[] = objects.keys.map((): number => -Infinity);
      const discontinuities: boolean[] = [];
      for (const { clip, mirror, tracks } of sources) {
        const repeated: boolean = clip.loop === "repeat" && clip.duration > 0;
        const reflected = mirror?.(time);
        const local: number =
          reflected?.time ?? (repeated ? time % clip.duration : time);
        const wraps: boolean = repeated && local === 0;
        for (const { track, place } of tracks) {
          const first: number = track.times[0]!;
          if (first > time || first < starts[place]!) continue;
          starts[place] = first;
          discontinuities[place] =
            first === time ||
            wraps ||
            (reflected?.reversedFromLeft !== true && stepsAt(track, local));
        }
      }
      const result: Boundary = { ...boundary, discontinuities };
      left.set(time, result);
      return result;
    };
  } catch (error) {
    const fault: IBoundaryFault = boundaryFault(error);
    return (): Boundary => fault;
  }
}

function boundaryFault(error: unknown): IBoundaryFault {
  return {
    success: false,
    fault: error instanceof Error ? error.message : String(error),
  };
}

/*
 * A STEP track changes at every key after its first, including its last key.
 */
function stepsAt(track: IAutoMovieTrack, time: number): boolean {
  return (
    track.interpolation === "step" &&
    time > track.times[0]! &&
    track.times.includes(time)
  );
}

/*
 * Refuse absent or unreadable values at the addressed boundary.
 */
function readBoundary(
  boundary: Boundary,
  key: string,
  side: string,
  path: string,
  out: IAutoMovieViolationCollector,
): number[] | undefined {
  if (!boundary.success) {
    out.push(
      "type",
      path,
      `${side} object motion could not be sampled: ${boundary.fault}`,
      key,
    );
    return undefined;
  }
  const place: number = boundary.places.get(key) ?? -1;
  const value: number[] | undefined = boundary.channels[place]?.value;
  if (boundary.discontinuities?.[place] === true)
    out.push(
      "type",
      path,
      `${side} requires a left limit at a track start, STEP key or loop wrap`,
      key,
    );
  else if (value === undefined)
    out.push(
      "type",
      path,
      `${side} lacks an active object-motion track for the requested prop channel`,
      key,
    );
  else return value;
  return undefined;
}

/*
 * Compare magnitudes in channel units, using the sign-invariant short rotation
 * arc for unit quaternions.
 */
function channelDistance(
  component: IAutoMovieNodeChannel["path"],
  left: number[],
  right: number[],
  path: string,
  out: IAutoMovieViolationCollector,
): number | undefined {
  if (component === "rotation") {
    const a: number = Math.hypot(...left);
    const b: number = Math.hypot(...right);
    const count: number = out.items.length;
    out.unitQuaternion(
      path,
      { x: left[0]!, y: left[1]!, z: left[2]!, w: left[3]! },
      "outgoing prop rotation",
    );
    out.unitQuaternion(
      path,
      { x: right[0]!, y: right[1]!, z: right[2]!, w: right[3]! },
      "incoming prop rotation",
    );
    if (out.items.length !== count) return undefined;
    const delta: number[] = left.map(
      (v: number, i: number): number => v / a - right[i]! / b,
    );
    const sum: number[] = left.map(
      (v: number, i: number): number => v / a + right[i]! / b,
    );
    // The two chord lengths are proportional to sine and cosine of a
    // quarter angle. Choosing the shorter chord folds antipodal signs.
    const difference: number = Math.hypot(...delta);
    const addition: number = Math.hypot(...sum);
    return (
      4 *
      Math.atan2(Math.min(difference, addition), Math.max(difference, addition))
    );
  }
  if (left.length !== right.length) {
    out.push(
      "type",
      path,
      "prop morph samples must have the same target count",
      right.length,
    );
    return undefined;
  }

  if (component === "translation")
    return Math.hypot(
      left[0]! - right[0]!,
      left[1]! - right[1]!,
      left[2]! - right[2]!,
    );
  let max: number = 0;
  for (let i: number = 0; i < left.length; i++)
    max = Math.max(max, Math.abs(left[i]! - right[i]!));
  return max;
}
