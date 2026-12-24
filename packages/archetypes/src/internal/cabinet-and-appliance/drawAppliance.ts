import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { APPLIANCE_BANDS } from "./APPLIANCE_BANDS";
import { APPLIANCE_UNITS } from "./APPLIANCE_UNITS";

/** The dimensions of a kitchen or laundry appliance, published or a specimen's. */
export function drawAppliance(
  kind: AutoMovieArchetypeAppliance.Kind,
  params: Readonly<
    Partial<Record<AutoMovieArchetypeAppliance.Dimension, number>>
  > & { readonly sizes?: "published" | "specimen" },
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeAppliance.Dimension> {
  const option = (of: AutoMovieArchetypeAppliance.Kind) => ({
    choices: {
      sizes: specimenChoice<AutoMovieArchetypeAppliance.Dimension>(
        params.sizes,
        APPLIANCE_BANDS[of],
        APPLIANCE_UNITS,
      ),
    },
  });
  const {
    height,
    width,
    depth,
    pullHeight,
    cavityHeight,
    cavityWidth,
    cavityDepth,
    door,
    drumFlat,
    drumDepth,
    lipRadius,
    mass,
  } = params;
  return {
    family: "appliance",
    units: APPLIANCE_UNITS,
    seed,
    fixed: {
      height,
      width,
      depth,
      pullHeight,
      cavityHeight,
      cavityWidth,
      cavityDepth,
      door,
      drumFlat,
      drumDepth,
      lipRadius,
      mass,
    },
    choices: {
      kind: {
        value: kind,
        options: {
          refrigerator: option("refrigerator"),
          cooker: option("cooker"),
          microwave: option("microwave"),
          washingMachine: option("washingMachine"),
        },
      },
    },
  };
}
