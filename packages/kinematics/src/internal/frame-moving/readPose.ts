import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedParted,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { holderLink } from "../frame-owners/holderLink";
import type { IPasses } from "../leg-solving/IPasses";
import { linkChain } from "../motion-measuring/linkChain";
import { findPieces } from "../pose-joining/findPieces";
import type { IMoving } from "./IMoving";
import { WORLD } from "./WORLD";
import { carryMotion } from "./carryMotion";
import { frameOfLink } from "./frameOfLink";
import { readJointValues } from "./readJointValues";
import { velocityOfLink } from "./velocityOfLink";

/**
 * Read the state of some bodies from their curves, as every solve takes it.
 *
 * A held body is placed by the link that holds it, whatever that one follows itself. A
 * body whose curves say nothing of its root is left out, because no place of it is known.
 * A link that has come off stands in the world by its own curves.
 *
 * A bearer that nobody names only places the link on which its load hangs, so only the joints above
 * that link are read of it.
 */
export function readPose(props: {
  readonly passes: Pick<IPasses, "sweepTree">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  /** Prepared lookup for repeated sided reads of these same pieces. */
  readonly framePieces?: ReturnType<typeof findPieces.prepare>["at"];
  readonly bodies: Iterable<number>;
  /**
   * The links of each body whose places are asked. The joints that move none of them stay at `still`.
   * Absent or `null` for a body, all of its joints are read.
   */
  readonly links?: ReadonlyMap<number, readonly number[] | null>;
  readonly second: number;
  readonly side: AutoMovieCompilerSide;
}): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const asked: Map<number, Set<number> | null> = new Map();
  for (const body of props.bodies) {
    const links: readonly number[] | null = props.links?.get(body) ?? null;
    asked.set(body, links && new Set(links));
  }
  const named: readonly number[] = [...asked.keys()];
  const framePieces = props.framePieces ?? (named.length > 1 ? findPieces.prepare(props.pieces).at : undefined);
  // A single load on a world-rooted bearer visits each body and its sweep at most once.
  // Resolve both at this sample, since the hold can change even between sides of a knot.
  const solo = named[0];
  const load = framePieces && named.length === 1 && solo !== undefined && solo >= 0 && asked.get(solo) === null
    ? findEntry(solo)
    : undefined;
  const carrierId = load?.holder.body;
  // Map keys turn -0 into +0 for lookup. The pose still carries the original frame's body.
  const bearer = carrierId !== undefined && carrierId >= 0 && carrierId !== solo
    ? findEntry(carrierId === 0 ? 0 : carrierId)
    : undefined;
  const graph = bearer?.holder.body === -1 ? undefined : collect();
  const read = (
    body: number,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody | null> => {
    const known: IAutoMovieResolvedPose.IBody | null | undefined = graph?.found.get(
      body,
    );
    if (known !== undefined) return { success: true, value: known };
    // A body that would hold itself through others finds nothing and ends the walk.
    graph?.found.set(body, null);
    const entry = graph ? graph.entries.get(body) : body === carrierId ? bearer : load;
    if (!entry) return { success: true, value: null };
    const { pieces, holder: link }: IEntry = entry;
    let holder: IMoving = WORLD;
    if (link.body !== -1) {
      const carrier: IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody | null> = read(
        link.body,
      );
      if (!carrier.success || carrier.value === null) return carrier;
      let swept = graph?.bearers.get(link.body);
      if (!swept) {
        swept = props.passes.sweepTree({
          rig: props.staging.bodies[link.body]!.rig,
          pose: carrier.value,
          want: {
            links: graph ? Int32Array.from(graph.carrying.get(link.body)!) : Int32Array.of(link.link),
            velocities: true,
          },
        });
        graph?.bearers.set(link.body, swept);
      }
      if (!swept.success) return swept;
      holder = {
        at: frameOfLink(swept.value.frames, link.link),
        velocity: velocityOfLink(swept.value.velocities!, link.link),
      };
    }
    const { at: root, velocity }: IMoving = carryMotion(
      holder,
      readFrameCurves(entry.place, entry.attitude, props.second, props.side),
    );
    const rates = new Float64Array(pieces.still.length);
    const links: Iterable<number> | null = !graph && body === carrierId
      ? [load!.holder.link]
      : asked.get(body) ?? null;
    const value: IAutoMovieResolvedPose.IBody = {
      body,
      root,
      velocity,
      values: readJointValues(
        pieces,
        props.second,
        props.side,
        rates,
        links === null
          ? undefined
          : jointsAbove(props.staging.bodies[body]!.rig, links),
      ),
      rates,
      ...partedOf(pieces, props.second, props.side),
    };
    graph?.found.set(body, value);
    return { success: true, value };
  };

  const bodies: IAutoMovieResolvedPose.IBody[] = [];
  for (const body of named) {
    const one: IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody | null> = read(
      body,
    );
    if (!one.success) return one;
    if (one.value !== null) bodies.push(one.value);
  }
  return { success: true, value: { bodies } };

  function collect() {
    const entries = new Map<number, IEntry | null>();
    const carrying = new Map<number, Set<number>>();
    // Keep even missing entries from the first lookups. Each new bearer follows its load.
    for (const body of asked.keys()) {
      const entry = load !== undefined && body === solo
        ? load
        : bearer !== undefined && body === carrierId ? bearer : findEntry(body);
      entries.set(body, entry);
      if (entry === null || entry.holder.body === -1) continue;
      const { holder } = entry;
      const loads = carrying.get(holder.body);
      if (loads) loads.add(holder.link);
      else carrying.set(holder.body, new Set([holder.link]));
      const links: Set<number> | null | undefined = asked.get(holder.body);
      if (links === undefined) asked.set(holder.body, new Set([holder.link]));
      else links?.add(holder.link);
    }
    return {
      entries,
      carrying,
      found: new Map<number, IAutoMovieResolvedPose.IBody | null>(),
      bearers: new Map<number, ReturnType<IPasses["sweepTree"]>>(),
    };
  }

  function findEntry(body: number): IEntry | null {
    const pieces = framePieces
      ? framePieces(body, props.second, props.side)
      : findPieces(props.pieces, body, props.second, props.side);
    if (pieces === null) return null;
    const { place, attitude, holder: relation } = pieces;
    if (place === null || attitude === null) return null;
    const holder: IEntry["holder"] | null = relation === -1
      ? { body: -1, link: -1 }
      : holderLink(props.staging, body, relation);
    return holder && { pieces, place, attitude, holder };
  }
}

/** The curves of a body that hold at the second. */
interface IEntry extends Record<"place" | "attitude", IAutoMovieStagedCurve> {
  readonly pieces: IAutoMovieResolvedPieces;

  /** The link in whose axes its root is stated. A body of -1 is the world. */
  readonly holder: { readonly body: number; readonly link: number };
}

/** The coordinates of all joints that move some links of a rig against its root. */
function jointsAbove(
  rig: IAutoMovieResolvedRig,
  links: Iterable<number>,
): Iterable<number> {
  const found: Set<number> = new Set();
  for (const link of links)
    for (const one of linkChain(rig, link)) {
      const { first, count } = rig.links[one]!;
      for (
        let coordinate: number = first;
        coordinate < first + count;
        ++coordinate
      )
        found.add(coordinate);
    }
  return found;
}

/** The links that are off then. Seen from the left, one that comes off at the second itself still holds. */
function partedOf(
  { interval, parted = [] }: IAutoMovieResolvedPieces,
  second: number,
  side: AutoMovieCompilerSide,
): Pick<IAutoMovieResolvedPose.IBody, "parted"> {
  const off: readonly IAutoMovieResolvedParted[] = parted.flatMap(
    ({ link, place, attitude }) => {
      const from: number = place.times[0]!;
      // At the first second of the entry nothing lies on its left side.
      const isOff: boolean = side === "right" || second <= interval.start
        ? from <= second
        : from < second;
      if (!isOff) return [];
      const { at, velocity }: IMoving = readFrameCurves(place, attitude, second, side);
      return [{ link, frame: at, velocity }];
    },
  );
  return off.length === 0 ? {} : { parted: off };
}
