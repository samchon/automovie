import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import * as AutoMovieGeometryLoftSectionNativeOperations from "../../../operations/AutoMovieGeometryLoftSectionNativeOperations";
import type { Reader } from "./Reader";
import { chainPhase } from "./chainPhase";
import { chainPoint } from "./chainPoint";
import { phaseFrom } from "./phaseFrom";
import { pointFrom } from "./pointFrom";
import { section } from "./section";
import { reader } from "./types/reader";
import { valued } from "./valued";

const declares = AutoMovieGeometryLoftSectionNativeOperations.declares;
const prepare = AutoMovieGeometryLoftSectionNativeOperations.prepare;

/** Prepare a native section's point and phase readers. */
export function curve(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieResult<IAutoMovieLoftSectionNative.ICurve, IAutoMovieGeometryError, null> {
  if (declares(inputs)) {
    const input: IAutoMovieResult<IAutoMovieViewChain.IFieldInput, IAutoMovieGeometryError, null> = valued(
      inputs,
    );
    if (!input.success) return input;
    const points: IAutoMovieResult<IAutoMovieViewChain.ISection, IAutoMovieGeometryError, null> = section(
      input.value,
    );
    if (!points.success) return points;
    const phases: IAutoMovieResult<Reader, IAutoMovieGeometryError, null> = reader(
      input.value,
    );
    if (!phases.success) return phases;
    return {
      success: true,
      value: {
        point: chainPoint(points.value),
        phase: chainPhase(phases.value),
      },
    };
  }
  const geometry: IAutoMovieResult<IAutoMovieViewConic.ICurve, IAutoMovieGeometryError, null> = prepare(
    inputs,
  );
  if (!geometry.success) return geometry;
  return {
    ...geometry,
    value: {
      point: pointFrom(geometry.value),
      phase: phaseFrom(geometry.value),
    },
  };
}
