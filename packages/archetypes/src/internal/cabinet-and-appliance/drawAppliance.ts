import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { ApplianceDimension } from "./ApplianceDimension";
import type { ApplianceKind } from "./ApplianceKind";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { APPLIANCE_BANDS } from "./APPLIANCE_BANDS";
import { APPLIANCE_UNITS } from "./APPLIANCE_UNITS";

/** The dimensions of a kitchen or laundry appliance, published or a specimen's. */
export function drawAppliance(
  kind: ApplianceKind,
  params: Readonly<
    Partial<Record<ApplianceDimension, number>>
  > & { readonly sizes?: "published" | "specimen" },
  seed: number | undefined,
): IAutoMovieModelDraw<ApplianceDimension> {
  const option = (of: ApplianceKind) => ({
    choices: {
      sizes: specimenChoice<ApplianceDimension>(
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
