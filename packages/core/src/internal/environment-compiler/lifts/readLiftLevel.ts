import type {
  IAutoMovieEnvironmentLift,
  IAutoMovieErrorRange,
} from "@automovie/interface";

import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import type { IBuildingFill } from "../buildings/IBuildingFill";
import { fillBuildingOpening } from "../buildings/fillBuildingOpening";
import type { ILiftLevel } from "./ILiftLevel";

/**
 * Read the landing doors of a lift and the distance that they and a landing take
 * between two stops.
 *
 * Neither needs the car, so stops that stand too close are found together with a
 * car that does not fit.
 *
 * @param content The lift.
 * @param context Reads the models and takes the findings.
 * @returns The level, or `null` after its findings.
 */
export function readLiftLevel(
  { wall, landing, doors: { values, ...doors } }: IAutoMovieEnvironmentLift,
  { model, report }: IEnvironmentDraftContext,
): ILiftLevel | null {
  const walled: boolean = admitEnvironmentNumber("wall", wall, LENGTH, report);
  const thickness: number = landing?.thickness ?? 0;
  const floored: boolean =
    landing === undefined ||
    admitEnvironmentNumber("landing.thickness", thickness, LENGTH, report);
  if (doors.aperture === undefined)
    report({
      kind: "affordance",
      axis: "doors.aperture",
      value: null,
      reason: "the landing doors state no aperture, so nobody can board",
      fix: "name the site of their clear passage",
    });
  if (values !== undefined)
    report({
      kind: "parameter",
      axis: "doors.values",
      value: values,
      reason: "the landing doors stand as the lift's `rest` states them",
      fix: "state `rest.doors` in place of the values",
    });
  if (!walled) return null;
  const fill: IBuildingFill | null = fillBuildingOpening(
    doors,
    "doors",
    wall,
    { model, report },
  );
  return fill === null || !floored
    ? null
    : { doors: fill, spacing: fill.height + thickness };
}

/** A length above zero. */
const LENGTH: Omit<IAutoMovieErrorRange, "kind"> = {
  minimum: 0,
  maximum: null,
  unit: "m",
  open: "minimum",
};
