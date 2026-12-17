import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { ARMOUR_PLATE } from "./ARMOUR_PLATE";
import type { IArmourShell } from "./IArmourShell";
import { armourSleeve } from "./armourSleeve";

/**
 * A vambrace or a greave: an open oval tube over the whole forearm or lower leg.
 * A fitted one is round, its inner side on the limb.
 *
 * @param measure The wearer's measures in metres; absent for a catalogue piece.
 */
export function declareLimbGuard(
  values: Readonly<Record<AutoMovieArchetypeArmour.Dimension, number>>,
  kind: "vambrace" | "greave",
  measure: IAutoMovieBodyMeasure | undefined,
): IArmourShell {
  const fit =
    measure === undefined
      ? null
      : kind === "greave"
        ? { radius: measure.shankRadius, height: measure.shank }
        : { radius: measure.forearmRadius, height: measure.forearm };
  const { thickness } = values;
  const size =
    fit === null
      ? values
      : {
          height: fit.height,
          width: 2 * (fit.radius + thickness),
          depth: 2 * (fit.radius + thickness),
        };
  return {
    parts: [
      {
        id: "guard",
        ...ARMOUR_PLATE,
        shape: armourSleeve(
          size.height,
          size.width / 2,
          size.depth / 2,
          thickness,
          fit !== null,
        ),
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: -size.height / 2 } },
        child: { part: "guard" },
      },
    ],
    derived: fit === null ? {} : size,
  };
}
