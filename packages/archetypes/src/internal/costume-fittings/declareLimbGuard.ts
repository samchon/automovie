import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { HALF } from "../model-laws/HALF";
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
    fit === null
      ? null
      : AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: 2, powers: { radius: 1 } },
              { factor: 2, powers: { thickness: 1 } },
            ],
          },
          { radius: fit.radius, thickness },
        );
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
          AutoMovieCoreModelCompiler.derive(HALF, { a: size.width }),
          AutoMovieCoreModelCompiler.derive(HALF, { a: size.depth }),
          thickness,
          fit !== null,
        ),
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: {
            y: -AutoMovieCoreModelCompiler.derive(HALF, { a: size.height }),
          },
        },
        child: { part: "guard" },
      },
    ],
    derived: fit === null ? {} : size,
  };
}
