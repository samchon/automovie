import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryViewConic } from "../../../geometry/curve/AutoMovieGeometryViewConic";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import { AutoMovieGeometryViewChain } from "../../../geometry/surface/AutoMovieGeometryViewChain";
import * as AutoMovieGeometryLoftSectionNativeOperations from "../../../operations/AutoMovieGeometryLoftSectionNativeOperations";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import { section } from "./section";
import { valued } from "./valued";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const declares = AutoMovieGeometryLoftSectionNativeOperations.declares;
const prepare = AutoMovieGeometryLoftSectionNativeOperations.prepare;

/** Prepare the native section's scalar radius without derivatives. */
export function value(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<number>, IAutoMovieGeometryError, null> {
  if (declares(inputs)) {
    const mapped: IAutoMovieResult<IAutoMovieViewChain.IFieldInput, IAutoMovieGeometryError, null> = valued(
      inputs,
    );
    if (!mapped.success) return mapped;
    const chain: IAutoMovieResult<IAutoMovieViewChain.ISection, IAutoMovieGeometryError, null> = section(
      mapped.value,
    );
    if (!chain.success) return chain;
    const read: ReturnType<typeof AutoMovieGeometryViewChain.read> =
      AutoMovieGeometryViewChain.read(chain.value);
    return {
      ...chain,
      value(
        phi: number,
      ): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
        const at: IAutoMovieViewChain.IRead | null = read(phi);
        return at === null
          ? refuseGeometry("surface", "The split-quarter chain has no admitted phase reading.", { path: "$input.phase", value: phi })
          : { success: true, value: hypotBinary64(at.point[0], at.point[1]) };
      },
    };
  }
  const geometry: IAutoMovieResult<IAutoMovieViewConic.ICurve, IAutoMovieGeometryError, null> = prepare(
    inputs,
  );
  if (!geometry.success) return geometry;
  return {
    ...geometry,
    value(
      phi: number,
    ): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
      return AutoMovieGeometryViewConic.value(geometry.value, phi);
    },
  };
}
