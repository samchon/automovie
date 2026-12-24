import type {
  AutoMovieCompilerSide,
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IBodyCurves } from "./IBodyCurves";
import type { ICurveTrack } from "./ICurveTrack";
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

const PRODUCER: string = "AutoMovieKinematicsLinkTravel.prepare";

/** Number the links of bodies and of what holds them, and prepare their places and bounds. */
export function prepareTravel({ movement, bodies: asked, interval }: AutoMovieKinematicsLinkTravel.IProps): IAutoMovieStagingResult<AutoMovieKinematicsLinkTravel.ITravel> {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const report: ReportFinding = (finding) => {
    errors.push(stagedFinding(PRODUCER, finding));
  };
  const { start, end } = interval;
  if ((start <= end) === false)
    report({
      kind: "range", segments: ["interval"], value: [start, end], expected: "A second and a later or equal one",
      reason: `The interval ends at ${end} s and begins at ${start} s.`, fix: "Let the interval end behind its begin.",
    });
  const rigs: readonly IAutoMovieResolvedRig[] = movement.type === "motion"
    ? movement.motion.bodies.map(({ rig }) => rig)
    : movement.staging.bodies.map(({ rig }) => rig);
  asked.forEach((body, index) => {
    if (!pointsAt(body, rigs.length))
      report({
        kind: "reference", segments: ["bodies", index], value: body, expected: `The number of one of ${rigs.length} bodies`,
        reason: `The movement has no body with the number ${body}.`, fix: "Name a body that the movement has.",
      });
  });
  if (errors.length) return { success: false, value: null, errors };

  // Each body is entered behind what holds it, however long that chain is.
  const found: Map<number, IBodyCurves | null> = new Map();
  const order: number[] = [];
  for (const body of asked) {
    const chain: number[] = [];
    for (let next: number = body; next >= 0 && !found.has(next); ) {
      const curves: IBodyCurves | null = curvesOf(movement, next, interval, report);
      found.set(next, curves);
      chain.push(next);
      next = curves ? curves.carrier : -1;
      if (chain.includes(next)) {
        report({
          kind: "cycle", segments: ["bodies"], value: chain.slice(chain.indexOf(next)), expected: "A holder that is not held by what it holds",
          reason: `The body ${next} is held by a body that it holds.`, fix: "Let one of these bodies stand in the world.",
        });
        next = -1;
      }
    }
    order.push(...chain.reverse());
  }
  if (errors.length) return { success: false, value: null, errors };

  const first: Int32Array = new Int32Array(rigs.length).fill(-1);
  let count: number = 0;
  const bodies: readonly ITravelBody[] = order.map((body) => {
    const rig: IAutoMovieResolvedRig = rigs[body]!;
    const curves: IBodyCurves = found.get(body)!;
    first[body] = count;
    count += rig.links.length;
    return {
      rig, curves, first: first[body]!, place: trackCurve(curves.place, interval), attitude: trackCurve(curves.attitude, interval),
      coordinates: curves.coordinates.map((curve, index) => (curve && rig.coordinates[index]!.link >= 0 ? trackCurve(curve, interval) : null)),
    };
  });
  const tracks: readonly ICurveTrack[] = bodies.flatMap(({ place, attitude, coordinates }) => [place, attitude, ...coordinates.filter((track) => track !== null)]);
  return {
    success: true,
    value: {
      links: numberLinks(bodies, first), first,
      knots: rising(start < end ? [start, end, ...tracks.flatMap((track) => [...track.knots])] : [start]),
      jumps: rising(tracks.flatMap(trackJumps)),
      place: (at, out) => placeLinks(bodies, at[0]!, start < end && at[0]! >= end ? "left" : "right", out),
      vary: (from, to, out) => varyLinks(bodies, from[0]!, to[0]!, out),
      bend: (from, to, out) => bendLinks(bodies, from, to, out),
    },
  };
}

function curvesOf(
  movement: AutoMovieKinematicsLinkTravel.IProps["movement"], body: number, interval: IAutoMovieMotionInterval, report: ReportFinding,
): IBodyCurves | null {
  return movement.type === "motion"
    ? heldCurves(movement.motion, body, interval, report)
    : solvedCurves(movement.staging, movement.pieces, body, interval, report);
}

/** Write the frames of all links at one second. A holder is placed before what it holds. */
function placeLinks(bodies: readonly ITravelBody[], second: number, side: AutoMovieCompilerSide, out: Float64Array): void {
  const placed: Map<number, AutoMovieKinematicsTreeSweep.ISweep> = new Map();
  for (const { rig, curves, first } of bodies) {
    const sweep = placeBody(rig, curves, second, side, false, curves.carrier < 0 ? null : placed.get(curves.carrier)!);
    placed.set(curves.body, sweep);
    out.set(sweep.frames, 7 * first);
  }
}

/** Seconds in rising order, each once. */
function rising(seconds: readonly number[]): Float64Array {
  return Float64Array.from(new Set(seconds)).sort((a, b) => a - b);
}
