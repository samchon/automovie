import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysicalStanceAllocation } from "../../physics/AutoMovieEnginePhysicalStanceAllocation";
import { add, scale, subtract } from "../vectors/vector3";
import { PHYSICAL_STANCE_BALANCE_GAIN } from "./PHYSICAL_STANCE_BALANCE_GAIN";

export function lawPhysicalStanceAllocation(
  capture: IAutoMovieVector3,
  reference: IAutoMovieVector3,
  bias?: AutoMovieEnginePhysicalStanceAllocation.ILawBias,
): IAutoMovieVector3 {
  return add(
    add(
      capture,
      scale(
        subtract(capture, reference),
        PHYSICAL_STANCE_BALANCE_GAIN,
      ),
    ),
    { x: bias?.x ?? 0, y: 0, z: bias?.z ?? 0 },
  );
}
