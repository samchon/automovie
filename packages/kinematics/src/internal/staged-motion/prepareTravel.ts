import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IBodyCurves } from "./IBodyCurves";
import type { ICurveTrack } from "./ICurveTrack";
import type { ITrackJump } from "./ITrackJump";
import type { ITravelBody } from "./ITravelBody";
import type { ReportFinding } from "./ReportFinding";
import { bendLinks } from "./bendLinks";
import { heldCurves } from "./heldCurves";
import { numberLinks } from "./numberLinks";
import { placeBody } from "./placeBody";
import { pointsAt } from "./pointsAt";
import { solvedCurves } from "./solvedCurves";
import { stagedFinding } from "./stagedFinding";
import { trackCurve } from "./trackCurve";
import { trackJumps } from "./trackJumps";
import { varyLinks } from "./varyLinks";

/**
 * Number the links of bodies and of what holds them, and prepare their places and bounds.
 *
 * A body whose way is not known over the interval is left out, and so is what it holds.
 */
export function prepareTravel(
  props: AutoMovieKinematicsLinkTravel.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsLinkTravel.ITravel, AutoMovieKinematicsLinkTravel.ITravel>;
export function prepareTravel(
  props: AutoMovieKinematicsLinkTravel.IProps,
  need: "places" | undefined,
): IAutoMovieStagingResult<IReading, IReading>;
export function prepareTravel(
  props: AutoMovieKinematicsLinkTravel.IProps,
  need: "units",
): IAutoMovieStagingResult<IUnitTravel, IUnitTravel>;
export function prepareTravel(
  { movement, bodies: named, interval: stated }: AutoMovieKinematicsLinkTravel.IProps,
  need?: "places" | "units",
): IAutoMovieStagingResult<IReading, IReading> {
  const errors: StagedFinding[] = [];
  const report: ReportFinding = (finding) => {
    errors.push(stagedFinding(PRODUCER, finding));
  };
  const interval: IAutoMovieMotionInterval = orderInterval(stated);
  const { start, end } = interval;
  if (interval !== stated)
    report({
      kind: "range", segments: ["interval"], value: [stated.start, stated.end], expected: "A second and a later or equal one",
      reason: `The interval ends at ${stated.end} s and begins at ${stated.start} s. It is read from ${start} to ${end} s.`, fix: "Let the interval end behind its begin.",
    });
  const rigs: readonly IAutoMovieResolvedRig[] = movement.type === "motion"
    ? movement.motion.bodies.map(({ rig }) => rig)
    : movement.staging.bodies.map(({ rig }) => rig);
  const asked: Int32Array = named.filter((body) => pointsAt(body, rigs.length));
  named.forEach((body, index) => {
    if (!pointsAt(body, rigs.length))
      report({
        kind: "reference", segments: ["bodies", index], value: body, expected: `The number of one of ${rigs.length} bodies`,
        reason: `The movement has no body with the number ${body}.`, fix: "Name a body that the movement has.",
      });
  });

  // Each body is entered behind what holds it, however long that chain is.
  const found: Map<number, IBodyCurves | null> = new Map();
  const order: number[] = [];
  for (const body of asked) {
    const chain: number[] = [];
    let isKnown: boolean = true;
    let next: number = body;
    while (next >= 0 && !found.has(next)) {
      const curves: IBodyCurves | null = curvesOf(
        movement,
        next,
        interval,
        report,
      );
      found.set(next, curves);
      chain.push(next);
      isKnown = curves !== null;
      next = curves ? curves.carrier : -1;
      if (chain.includes(next)) {
        report({
          kind: "cycle",
          segments: ["bodies"],
          value: chain.slice(chain.indexOf(next)),
          expected: "A holder that is not held by what it holds",
          reason: `The body ${next} is held by a body that it holds.`,
          fix: "Let one of these bodies stand in the world.",
        });
        isKnown = false;
        next = -1;
      }
    }
    if (isKnown && (next < 0 ||
      found.get(next)))
      order.push(...chain.reverse());
    else for (const one of chain) found.set(one, null);
  }

  const first: Int32Array = new Int32Array(rigs.length).fill(-1);
  let count: number = 0;
  const indexBody = (body: number): IPlacedBody => {
    const rig: IAutoMovieResolvedRig = rigs[body]!;
    const curves: IBodyCurves = found.get(body)!;
    first[body] = count;
    count += rig.links.length;
    return { rig, curves, first: first[body]! };
  };
  if (need === "places") {
    const place = preparePlacing(order.map(indexBody));
    return answerWith({ first, count, place }, errors);
  }
  const bodies: readonly ITravelBody[] = order.map((body) => {
    const { rig, curves, first: offset } = indexBody(body);
    return {
      rig,
      curves,
      first: offset,
      place: trackCurve(curves.place, interval),
      attitude: trackCurve(curves.attitude, interval),
      coordinates: curves.coordinates.map(
        (curve, index) => (curve && rig.coordinates[index]!.link >= 0
          ? trackCurve(curve, interval)
          : null),
      ),
      parted: new Map(
        curves.parted?.map(({ link, place, attitude }) => [
          link,
          {
            place: trackCurve(place, interval),
            attitude: trackCurve(attitude, interval),
          },
        ]),
      ),
    };
  });
  const tracks: readonly ICurveTrack[] = bodies.flatMap(
    ({ place, attitude, coordinates, parted }) => [
      place,
      attitude,
      ...Array.from(parted.values()).flatMap((one) => [one.place, one.attitude]),
      ...coordinates.filter((track) => track !== null),
    ],
  );
  const place = preparePlacing(bodies);
  const jumps: readonly ITrackJump[] = tracks.flatMap(trackJumps);
  const travel: AutoMovieKinematicsLinkTravel.ITravel = {
    links: numberLinks(bodies, first),
    first,
    knots: rising(
      start < end
        ? [start, end, ...tracks.flatMap((track) => [...track.knots])]
        : [start],
    ),
    jumps: rising(jumps.map(({ second }) => second)),
    place: (at, out) =>
      place(at[0]!, start < end && at[0]! >= end ? "left" : "right", out),
    vary: (from, to, out) => varyLinks(bodies, from[0]!, to[0]!, out),
    bend: (from, to, out) => bendLinks(bodies, from, to, out),
  };
  if (need !== "units") return answerWith(travel, errors);
  return answerWith<IUnitTravel>(
    {
      ...travel,
      breaks: rising(
        jumps.filter((one) => one.breaks).map(({ second }) => second),
      ),
      placeAt: place,
    },
    errors,
  );
}
type IPlacedBody = Pick<ITravelBody, "rig" | "curves" | "first">;
type IUnitTravel = AutoMovieKinematicsLinkTravel.ITravel & {
  /** Seconds at which a place itself jumps, rising. The other ones in `jumps` are jumps of a rate. */
  readonly breaks: Float64Array;

  /** Write the frames of all links at one second, seen from one side of it. */
  readonly placeAt: AutoMovieKinematicsLinkTravel.IPlaces["place"];
};

type IReading = AutoMovieKinematicsLinkTravel.ITravel | AutoMovieKinematicsLinkTravel.IPlaces;

const PRODUCER: string = "AutoMovieKinematicsLinkTravel.prepare";

/** An interval that ends behind its begin. An end that is no number is the other one. */
function orderInterval(
  stated: IAutoMovieMotionInterval,
): IAutoMovieMotionInterval {
  if (stated.start <= stated.end) return stated;
  if (stated.end <= stated.start)
    return { start: stated.end, end: stated.start };
  // If only one endpoint falls on the clock, read a single pose there.
  const second = stated.start >= 0
    ? stated.start
    : stated.end >= 0
      ? stated.end
      : 0;
  return { start: second, end: second };
}

function curvesOf(
  movement: AutoMovieKinematicsLinkTravel.IProps["movement"], body: number, interval: IAutoMovieMotionInterval, report: ReportFinding,
): IBodyCurves | null {
  return movement.type === "motion"
    ? heldCurves(movement.motion, body, interval, report)
    : solvedCurves(movement.staging, movement.pieces, body, interval, report);
}

/** Share one coordinate buffer per active call, including reentrant reads. */
function preparePlacing(
  bodies: readonly IPlacedBody[],
): AutoMovieKinematicsLinkTravel.IPlaces["place"] {
  const width: number = bodies.reduce(
    (most, { rig, curves }) =>
      Math.max(
        most,
        rig.coordinates.length + 7 * (1 + (curves.parted?.length ?? 0)),
      ),
    0,
  );
  const scratch: Float64Array[] = [];
  let depth: number = 0;
  return (second, side, out) => {
    const slot: number = depth++;
    try {
      placeLinks(
        bodies,
        second,
        side,
        out,
        scratch[slot] ??= new Float64Array(width),
      );
    } finally {
      --depth;
    }
  };
}

/** Write the frames of all links at one second. A holder is placed before what it holds. */
function placeLinks(
  bodies: readonly IPlacedBody[],
  second: number,
  side: AutoMovieCompilerSide,
  out: Float64Array,
  scratchValues: Float64Array,
): void {
  const placed: Map<number, AutoMovieKinematicsTreeSweep.ISweep> = new Map();
  for (const { rig, curves, first } of bodies) {
    const sweep = placeBody(
      rig,
      curves,
      second,
      side,
      false,
      curves.carrier < 0 ? null : placed.get(curves.carrier)!,
      scratchValues,
      null,
    );
    placed.set(curves.body, sweep);
    out.set(sweep.frames, 7 * first);
  }
}

/** Seconds in rising order, each once. */
function rising(seconds: readonly number[]): Float64Array {
  return Float64Array.from(new Set(seconds)).sort((a, b) => a - b);
}
