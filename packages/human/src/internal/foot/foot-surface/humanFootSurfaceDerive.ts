import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanFootSurface,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanResultFailure } from "../../result/humanResultFailure";
import { humanFootSurfaceSide } from "./humanFootSurfaceSide";

/**
 * Sample final calibrated curves once without retaining body/input state.
 * Every principal foot station survives, with a shared source path at
 * Midfoot and eight uniform phases plus named and footprint-extremum phases.
 * Source extrema use 64 phase brackets and 40 bounded golden-section steps;
 * the landmark definition is limited to these retained source paths. No
 * point is lowered to a floor, fitted to a target or inferred from girth.
 */
export function humanFootSurfaceDerive(
  body: IAutoMovieHumanBodyCalibration,
  scale: number,
): IAutoMovieResult<IAutoMovieHumanFootSurface.IOutput, IAutoMovieGeometryError, null> {
  if (scale <= 0)
    return humanResultFailure("Foot exterior requires a positive metre scale", "scale", scale, "a positive metre scale");
  if (body.skeleton === undefined)
    throw new Error("Foot exterior requires a calibrated skeleton");
  const left: ReturnType<typeof humanFootSurfaceSide> = humanFootSurfaceSide(
    body,
    scale,
    "left",
  );
  if (!left.success) return left;
  const right: ReturnType<typeof humanFootSurfaceSide> = humanFootSurfaceSide(
    body,
    scale,
    "right",
  );
  const warnings: IAutoMovieGeometryError[] = [
    ...(left.warnings ?? []),
    ...(right.warnings ?? []),
  ];
  if (!right.success) return { ...right, warnings };
  const output: IAutoMovieHumanFootSurface.IOutput = {
    units: "metres",
    left: left.value,
    right: right.value,
  };
  // Every evaluation may borrow the same immutable source descriptor.
  function freeze<T extends object>(value: T): T {
    const children: unknown[] = Object.values(value);
    for (const child of children)
      if (child !== null && typeof child === "object") freeze(child);
    Object.freeze(value);
    return value;
  }
  return { success: true, value: freeze(output), warnings };
}
