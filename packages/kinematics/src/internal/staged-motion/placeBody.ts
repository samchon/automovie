import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IBodyCurves } from "./IBodyCurves";
import { placeRoot } from "./placeRoot";

const { readStagedCurve } = AutoMovieGeometryCubicPieceOperations;

/**
 * Place all links of a body at one second and side by the steps of the player, so that a
 * proof and a picture see the same places.
 *
 * @param rated Whether their velocities are computed too.
 * @param holder The links of the body that holds it, at the same second and side, or
 *   `null` in the world.
 * @param links Numbers of the links that are read. Those above them are placed too, and no
 *   other one. Absent, all links are placed.
 * @param activeCoords Optional precomputed coordinate indices along the ancestor closure of
 *   `links` so only curves needed by the swept links are evaluated.
 */
export function placeBody(
  rig: IAutoMovieResolvedRig,
  curves: IBodyCurves,
  second: number,
  side: AutoMovieCompilerSide,
  rated: boolean,
  holder: AutoMovieKinematicsTreeSweep.ISweep | null,
  scratchValues?: Float64Array,
  scratchRates?: Float64Array | null,
  links?: Int32Array,
  activeCoords?: Int32Array,
  readCoords?: (
    second: number,
    side: AutoMovieCompilerSide,
    values: Float64Array,
    rates: Float64Array | null,
  ) => void,
): AutoMovieKinematicsTreeSweep.ISweep {
  const width: number = rig.coordinates.length;
  // The root and each link that came off have a place and an attitude behind the coordinates.
  const size: number = width + 7 * (1 + (curves.parted?.length ?? 0));
  const values: Float64Array = scratchValues && scratchValues.length >= size
    ? scratchValues
    : new Float64Array(size);
  let rates: Float64Array | null = null;
  if (rated) {
    if (scratchRates && scratchRates.length >= size) {
      scratchRates.fill(0, 0, size);
      rates = scratchRates;
    } else {
      rates = new Float64Array(size);
    }
  }
  const read = (curve: IAutoMovieStagedCurve, offset: number): void =>
    readStagedCurve(
      curve,
      second,
      side,
      values,
      rates,
      offset,
    );
  if (readCoords !== undefined) {
    values.set(curves.still);
    readCoords(second, side, values, rates);
  } else if (activeCoords !== undefined) {
    for (let i: number = 0; i < activeCoords.length; ++i) {
      const index: number = activeCoords[i]!;
      const curve: IAutoMovieStagedCurve | null = curves.coordinates[index]!;
      if (curve !== null) read(curve, index);
      else values[index] = curves.still[index]!;
    }
  } else if (links !== undefined) {
    const visited = new Uint8Array(rig.links.length);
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
          if (curve !== null) read(curve, c);
          else values[c] = curves.still[c]!;
        }
      }
    }
  } else {
    values.set(curves.still);
    for (let index: number = 0; index < curves.coordinates.length; ++index) {
      const curve: IAutoMovieStagedCurve | null = curves.coordinates[index]!;
      if (curve !== null) read(curve, index);
    }
  }
  read(curves.place, width);
  read(curves.attitude, width + 3);
  const root = placeRoot(
    values,
    rates,
    width,
    width + 3,
    holder && { frames: holder.frames, velocities: holder.velocities, link: curves.link },
  );
  const parted = curves.parted?.map(({ link, place, attitude }, index) => {
    const at: number = width + 7 * (index + 1);
    read(place, at);
    read(attitude, at + 3);
    const { root: frame, velocity } = placeRoot(values, rates, at, at + 3, null);
    return { link, frame, velocity };
  });
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig,
    want: { velocities: rated, ...(links && { links }) },
    pose: {
      body: curves.body,
      ...root,
      ...(parted && { parted }),
      values: values.subarray(0, width),
      rates: rates && rates.subarray(0, width),
    },
  });
  if (!swept.success)
    throw new Error(swept.errors[0]?.reason ?? `The links of ${rig.rig.id} were not placed.`);
  return swept.value;
}
