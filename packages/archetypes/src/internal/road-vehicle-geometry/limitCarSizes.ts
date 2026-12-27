import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { CAR_BODY_REASONS } from "./CAR_BODY_REASONS";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import type { CarDimension } from "./CarDimension";

/** Each of these sizes is above zero, and one that nothing else gives is the author's. */
export function limitCarSizes(
  sizes: readonly CarDimension[],
): Readonly<Partial<Record<CarDimension, IAutoMovieModelLimit<CarDimension>>>> {
  return Object.fromEntries(
    sizes.map((id): [CarDimension, IAutoMovieModelLimit<CarDimension>] => {
      const unit = CAR_RECIPE_UNITS[id];
      const leans: boolean = LEANS.has(id);
      return [
        id,
        {
          minimum: 0,
          maximum: unit === "degrees" ? (leans ? 90 : 180) : null,
          open: leans ? "both" : "minimum",
          required: true,
          unit,
          source: CAR_BODY_REASONS[id] ?? SOURCES[unit] ?? "Measure it on the car.",
        },
      ];
    }),
  );
}

/** An edge or a lever that leans less than level. */
const LEANS: ReadonlySet<CarDimension> = new Set<CarDimension>([
  "rearDoorCut",
  "gearSwing",
  "parkingSwing",
]);

/** How the author comes to a size that has no reason of its own. */
const SOURCES: Readonly<Partial<Record<AutoMovieModelUnit, string>>> = {
  m: "Measure the installed component in metres.",
  degrees: "Measure the opening or inclination in degrees.",
  "": "Use the steering gear specification.",
  kg: "Supply the measured kerb mass in kilograms.",
};
