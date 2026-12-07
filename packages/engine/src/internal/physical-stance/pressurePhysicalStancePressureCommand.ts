import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicalStancePressure } from "../../physics/AutoMovieEnginePhysicalStancePressure";
import { preparePhysicalBalanceNearest } from "../physical-balance/preparePhysicalBalanceNearest";
import type { IPhysicalStancePressureCommandResult } from "./IPhysicalStancePressureCommandResult";
import type { IPhysicalStancePressureCommandResultShape } from "./IPhysicalStancePressureCommandResultShape";
import { PHYSICAL_STANCE_PRESSURE_CENTER_OF_PRESSURE_WEIGHT } from "./PHYSICAL_STANCE_PRESSURE_CENTER_OF_PRESSURE_WEIGHT";

/**
 * Build a biped's centre of pressure command, or none.
 *
 * As IHMC's
 * `CenterOfPressureCommandCalculator.computeCenterOfPressureCommand`
 * (develop l.52-101): one foot in contact takes the command; with two, the
 * foot whose outer side holds the desired point (l.73-88), else both; with
 * none, no command. The weight is `CenterOfPressureObjectiveWeight` (l.39).
 * Soles face +z, so the left foot has the larger x. Points are world metres.
 */
export function pressurePhysicalStancePressureCommand(
  outlines: readonly AutoMovieEnginePhysicalStancePressure.IObjectiveInputOutline[],
  point: IAutoMovieVector3,
): IPhysicalStancePressureCommandResult {
  if (outlines.length === 0) return {};
  function command(limb?: number): IPhysicalStancePressureCommandResultShape {
    return {
      pressure: {
        point,
        weight: PHYSICAL_STANCE_PRESSURE_CENTER_OF_PRESSURE_WEIGHT,
        ...(limb !== undefined ? { limb } : {}),
      },
    };
  }
  if (outlines.length === 1) return command(outlines[0]!.limb);
  const soles: AutoMovieEnginePhysicalStancePressure.IObjectiveInputOutline[] = [
    ...outlines,
  ];
  // Left first, as `RobotSide.values` lists the sides (l.75).
  soles.sort((a, b): number => b.origin.x - a.origin.x);
  for (const [index, sole] of soles.entries()) {
    const outward: number =
      (index === 0 ? 1 : -1) * (point.x - sole.origin.x);
    const nearest: IAutoMovieVector3 =
      preparePhysicalBalanceNearest(sole.outline)(point);
    if (outward > 0 && nearest.x === point.x && nearest.z === point.z)
      return command(sole.limb);
  }
  return command();
}
