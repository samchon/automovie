import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { groupPieces } from "../piece-joining/groupPieces";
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
import { prepareFormShapes } from "./prepareFormShapes";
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
  askedLinks?: ReadonlyMap<number, ReadonlySet<number>>,
): IAutoMovieStagingResult<IUnitTravel, IUnitTravel>;
export function prepareTravel(
  { movement, bodies: named, interval: stated }: AutoMovieKinematicsLinkTravel.IProps,
  need?: "places" | "units",
  askedLinks?: ReadonlyMap<number, ReadonlySet<number>>,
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
  const declared = movement.type === "motion"
    ? movement.motion.bodies
    : movement.staging.bodies;
  let valid: number[] | undefined;
  named.forEach((body, index) => {
    if (pointsAt(body, declared.length)) valid?.push(body);
    else {
      valid ??= Array.from(named.subarray(0, index));
      report({
        kind: "reference", segments: ["bodies", index], value: body, expected: `The number of one of ${declared.length} bodies`,
        reason: `The movement has no body with the number ${body}.`, fix: "Name a body that the movement has.",
      });
    }
  });
  let groups: ReturnType<typeof groupPieces> | undefined;

  // Each body is entered behind what holds it, however long that chain is.
  const found: Map<number, IBodyCurves | null> = new Map();
  const order: number[] = [];
  for (const body of valid ?? named) {
    if (found.has(body)) continue;
    const chain: number[] = [];
    let isKnown: boolean = true;
    let next: number = body;
    while (next >= 0 && !found.has(next)) {
      const curves: IBodyCurves | null = movement.type === "motion"
        ? heldCurves(movement.motion, next, interval, report)
        : solvedCurves(
            movement.staging,
            (groups ??= groupPieces(movement.pieces)).get(next) ?? [],
            next,
            interval,
            report,
          );
      found.set(next, curves);
      chain.push(next);
      isKnown = curves !== null;
      next = curves ? curves.carrier : -1;
    }
    if (next >= 0) {
      const repeated: number = chain.indexOf(next);
      if (repeated >= 0) {
        report({
          kind: "cycle",
          segments: ["bodies"],
          value: chain.slice(repeated),
          expected: "A holder that is not held by what it holds",
          reason: `The body ${next} is held by a body that it holds.`,
          fix: "Let one of these bodies stand in the world.",
        });
        isKnown = false;
      }
    }
    if (isKnown && (next < 0 || found.get(next))) {
      for (let i: number = chain.length - 1; i >= 0; --i)
        order.push(chain[i]!);
    } else for (const one of chain) found.set(one, null);
  }

  const first: Int32Array = new Int32Array(declared.length).fill(-1);
  let count: number = 0;
  const indexBody = (body: number): IPlacedBody => {
    const rig: IAutoMovieResolvedRig = declared[body]!.rig;
    const curves: IBodyCurves = found.get(body)!;
    first[body] = count;
    count += rig.links.length;
    return { rig, curves, first: first[body]! };
  };
  if (need === "places") {
    const place = preparePlacing(order.map(indexBody));
    return answerWith({ first, count, place }, errors);
  }
  const grids = new Map<string, Pick<ICurveTrack, "knots" | "span">>();
  let neededByBody: Map<number, Set<number>> | undefined;
  if (askedLinks !== undefined) {
    neededByBody = new Map();
    for (const [body, links] of askedLinks) neededByBody.set(body, new Set(links));
    // Propagate carried link dependencies up through carrier chains (children come after carriers in `order`).
    for (let i: number = order.length - 1; i >= 0; --i) {
      const curves: IBodyCurves = found.get(order[i]!)!;
      if (curves.carrier < 0) continue;
      let carrierLinks = neededByBody.get(curves.carrier);
      if (carrierLinks === undefined) {
        carrierLinks = new Set();
        neededByBody.set(curves.carrier, carrierLinks);
      }
      carrierLinks.add(curves.link);
    }
  }
  const bodies: readonly ITravelBody[] = order.map((body) => {
    const { rig, curves, first: offset } = indexBody(body);
    const wantedSet: ReadonlySet<number> | undefined = neededByBody?.get(body);
    let closure: readonly number[] | undefined;
    let closureSet: ReadonlySet<number> | undefined;
    let sweepLinks: Int32Array | undefined;
    let activeCoords: Int32Array | undefined;
    let activeCoordSet: ReadonlySet<number> | undefined;
    if (wantedSet !== undefined) {
      const partedSet: ReadonlySet<number> | null = curves.parted?.length
        ? new Set(curves.parted.map(({ link }) => link))
        : null;
      const visited: Set<number> = new Set();
      const targetLinks: number[] = [];
      for (const link of wantedSet) {
        if (link < 0 || link >= rig.links.length) continue;
        targetLinks.push(link);
        for (
          let at: number = link;
          at >= 0 && !visited.has(at);
          at = rig.links[at]!.parent
        ) {
          visited.add(at);
          if (partedSet?.has(at)) break;
        }
      }
      targetLinks.sort((a, b) => a - b);
      closure = Array.from(visited).sort((a, b) => a - b);
      closureSet = visited;
      sweepLinks = Int32Array.from(targetLinks);
      const coordList: number[] = [];
      const coordSet: Set<number> = new Set();
      for (let i: number = 0; i < closure.length; ++i) {
        const { first, count } = rig.links[closure[i]!]!;
        if (first < 0) continue;
        for (let c: number = first; c < first + count; ++c) {
          coordList.push(c);
          coordSet.add(c);
        }
      }
      activeCoords = Int32Array.from(coordList);
      activeCoordSet = coordSet;
    }
    const formChannels: Set<string> = new Set();
    if (wantedSet !== undefined) {
      const byId = new Map(rig.rig.links.map((link) => [link.id, link] as const));
      for (const linkIndex of wantedSet) {
        if (linkIndex < 0 || linkIndex >= rig.links.length) continue;
        const declared = byId.get(rig.links[linkIndex]!.id);
        if (!declared?.forms?.length) continue;
        for (const form of declared.forms) formChannels.add(form.channel);
      }
    } else {
      for (const link of rig.rig.links) {
        if (!link.forms?.length) continue;
        for (const form of link.forms) formChannels.add(form.channel);
      }
    }
    return {
      rig,
      curves,
      first: offset,
      place: trackCurve(curves.place, interval, grids),
      attitude: trackCurve(curves.attitude, interval, grids),
      coordinates: curves.coordinates.map(
        (curve, index) => (curve && (
          (activeCoordSet !== undefined
            ? activeCoordSet.has(index)
            : rig.coordinates[index]!.link >= 0) ||
          formChannels.has(rig.coordinates[index]!.of)
        )
          ? trackCurve(curve, interval, grids)
          : null),
      ),
      parted: new Map(
        curves.parted
          ?.filter(({ link }) => closureSet === undefined || closureSet.has(link))
          .map(({ link, place, attitude }) => [
            link,
            {
              place: trackCurve(place, interval, grids),
              attitude: trackCurve(attitude, interval, grids),
            },
          ]),
      ),
      ...(closure !== undefined && { closure }),
      ...(sweepLinks !== undefined && { sweepLinks }),
      ...(activeCoords !== undefined && { activeCoords }),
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
  const shapes = prepareFormShapes(bodies, start, end, neededByBody);
  const jumps: readonly ITrackJump[] = tracks.flatMap(trackJumps);
  const travel: AutoMovieKinematicsLinkTravel.ITravel = {
    links: numberLinks(bodies, first),
    first,
    knots: rising(
      start < end
        ? [start, end, ...Array.from(grids.values()).flatMap(({ knots }) => [...knots])]
        : [start],
    ),
    jumps: rising(jumps.map(({ second }) => second)),
    place: (at, out) =>
      place(at[0]!, start < end && at[0]! >= end ? "left" : "right", out),
    vary: (from, to, out) => varyLinks(bodies, from[0]!, to[0]!, out),
    bend: (from, to, out) => bendLinks(bodies, from, to, out),
    ...(shapes !== undefined && { shapes }),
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
type IPlacedBody = Pick<ITravelBody, "rig" | "curves" | "first" | "sweepLinks" | "activeCoords">;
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
  const placements = bodies.some(({ curves }) => curves.carrier >= 0)
    ? new Array<Map<number, AutoMovieKinematicsTreeSweep.ISweep>>()
    : null;
  let depth: number = 0;
  return (second, side, out) => {
    const slot: number = depth++;
    const placed = placements ? (placements[slot] ??= new Map()) : null;
    try {
      placeLinks(
        bodies,
        second,
        side,
        out,
        scratch[slot] ??= new Float64Array(width),
        placed,
      );
    } finally {
      placed?.clear();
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
  placed: Map<number, AutoMovieKinematicsTreeSweep.ISweep> | null,
): void {
  for (const { rig, curves, first, sweepLinks, activeCoords } of bodies) {
    const sweep = placeBody(
      rig,
      curves,
      second,
      side,
      false,
      curves.carrier < 0 ? null : placed!.get(curves.carrier)!,
      scratchValues,
      null,
      sweepLinks,
      activeCoords,
    );
    placed?.set(curves.body, sweep);
    out.set(sweep.frames, 7 * first);
  }
}

/** Seconds in rising order, each once. */
function rising(seconds: readonly number[]): Float64Array {
  return Float64Array.from(new Set(seconds)).sort((a, b) => a - b);
}
