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
  /** The curves of a body with the link that holds it, or `null` where no place of it is known. */
  const entries: Map<number, IEntry | null> = new Map();
  const carrying = new Map<number, Set<number>>();
  // What bears a body is asked behind it, so the walk also comes to the bearers.
  for (const body of asked.keys()) {
    const entry: IEntry | null = findEntry(body);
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

  const found: Map<number, IAutoMovieResolvedPose.IBody | null> = new Map();
  const bearers = new Map<number, ReturnType<IPasses["sweepTree"]>>();
  const read = (
    body: number,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody | null> => {
    const known: IAutoMovieResolvedPose.IBody | null | undefined = found.get(
      body,
    );
    if (known !== undefined) return { success: true, value: known };
    // A body that would hold itself through others finds nothing and ends the walk.
    found.set(body, null);
    const entry: IEntry | null | undefined = entries.get(body);
    if (!entry) return { success: true, value: null };
    const { pieces, holder: link }: IEntry = entry;
    let holder: IMoving = WORLD;
    if (link.body !== -1) {
      const carrier: IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody | null> = read(
        link.body,
      );
      if (!carrier.success || carrier.value === null) return carrier;
      let swept = bearers.get(link.body);
      if (!swept) {
        swept = props.passes.sweepTree({
          rig: props.staging.bodies[link.body]!.rig,
          pose: carrier.value,
          want: { links: Int32Array.from(carrying.get(link.body)!), velocities: true },
        });
        bearers.set(link.body, swept);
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
    const links: ReadonlySet<number> | null = asked.get(body) ?? null;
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
    found.set(body, value);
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
