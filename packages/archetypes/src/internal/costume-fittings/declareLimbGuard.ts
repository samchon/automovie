import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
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
  const across: number | null =
    fit === null ? null : 2 * fit.radius + 2 * thickness;
  const size =
    fit === null || across === null
      ? values
      : { height: fit.height, width: across, depth: across };
  return {
    parts: [
      {
        id: "guard",
        ...ARMOUR_PLATE,
        shape: armourSleeve(
          size.height,
          0.5 * size.width,
          0.5 * size.depth,
          thickness,
          fit !== null,
        ),
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: -0.5 * size.height } },
        child: { part: "guard" },
      },
    ],
    derived: fit === null ? {} : size,
  };
}
