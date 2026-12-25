import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedParted,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { holderLink } from "../frame-owners/holderLink";
import type { IPasses } from "../leg-solving/IPasses";
import { findPieces } from "../piece-joining/findPieces";
import type { IMoving } from "./IMoving";
import { WORLD } from "./WORLD";
import { carryMotion } from "./carryMotion";
import { frameOfLink } from "./frameOfLink";
import { velocityOfLink } from "./velocityOfLink";

/**
 * Read the state of some bodies from their curves, as every solve takes it.
 *
 * A held body is placed by the link that holds it, whatever that one follows itself. A
 * body whose curves say nothing of its root is left out, because no place of it is known.
 * A link that has come off stands in the world by its own curves.
 */
export function readPose(props: {
  readonly passes: Pick<IPasses, "sweepTree">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly bodies: Iterable<number>;
  readonly second: number;
  readonly side: AutoMovieCompilerSide;
}): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const found: Map<number, IAutoMovieResolvedPose.IBody | null> = new Map();
  const read = (
    body: number,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody | null> => {
    const known: IAutoMovieResolvedPose.IBody | null | undefined = found.get(
      body,
    );
    if (known !== undefined) return { success: true, value: known };
    // A body that would hold itself through others finds nothing and ends the walk.
    found.set(body, null);
    const pieces: IAutoMovieResolvedPieces | null = findPieces(
      props.pieces,
      body,
      props.second,
      props.side,
    );
    if (pieces === null || pieces.place === null || pieces.attitude === null)
      return { success: true, value: null };
    let holder: IMoving = WORLD;
    if (pieces.holder !== -1) {
      const link: { readonly body: number; readonly link: number } | null = holderLink(
        props.staging,
        body,
        pieces.holder,
      );
      if (link === null) return { success: true, value: null };
      if (link.body !== -1) {
        const carrier: IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody | null> = read(
          link.body,
        );
        if (!carrier.success || carrier.value === null) return carrier;
        const swept: ReturnType<IPasses["sweepTree"]> = props.passes.sweepTree({
          rig: props.staging.bodies[link.body]!.rig,
          pose: carrier.value,
          want: { links: Int32Array.of(link.link), velocities: true },
        });
        if (!swept.success) return swept;
        holder = {
          at: frameOfLink(swept.value.frames, link.link),
          velocity: velocityOfLink(swept.value.velocities!, link.link),
        };
      }
    }
    const { at: root, velocity }: IMoving = carryMotion(
      holder,
      readFrameCurves(pieces.place, pieces.attitude, props.second, props.side),
    );
    const value: IAutoMovieResolvedPose.IBody = {
      body,
      root,
      velocity,
      ...coordinatesOf(pieces, props.second, props.side),
      ...partedOf(pieces, props.second, props.side),
    };
    found.set(body, value);
    return { success: true, value };
  };

  const bodies: IAutoMovieResolvedPose.IBody[] = [];
  for (const body of new Set(props.bodies)) {
    const one: IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody | null> = read(
      body,
    );
    if (!one.success) return one;
    if (one.value !== null) bodies.push(one.value);
  }
  return { success: true, value: { bodies } };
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

function coordinatesOf(
  pieces: IAutoMovieResolvedPieces,
  second: number,
  side: AutoMovieCompilerSide,
): { readonly values: Float64Array; readonly rates: Float64Array } {
  const values: Float64Array = pieces.still.slice();
  const rates: Float64Array = new Float64Array(values.length);
  pieces.coordinates.forEach((curve, coordinate): void => {
    if (curve !== null)
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, rates, coordinate);
  });
  return { values, rates };
}
