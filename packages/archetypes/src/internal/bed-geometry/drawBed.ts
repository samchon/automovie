import type {
  IAutoMovieModelBand,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { furnitureOptions } from "../furniture-geometry/furnitureOptions";
import { BED_BANDS } from "./BED_BANDS";
import { BED_BUILD } from "./BED_BUILD";
import { BED_UNITS } from "./BED_UNITS";
import { MATTRESS_SIZES } from "./MATTRESS_SIZES";

type Option = IAutoMovieModelOption<AutoMovieArchetypeBed.Dimension>;

const OPTIONS = furnitureOptions(BED_BANDS);

/**
 * The dimensions of the bed family, published or a specimen's, and a loose
 * mattress's catalogue size. `build` says what a raised platform leaves under its
 * side boards and between its feet and its mattress.
 */
export function drawBed(
  kind: AutoMovieArchetypeBed.Kind,
  params: Omit<AutoMovieArchetypeBed.IParams, "kind">,
  seed: number | undefined,
  build: Pick<
    AutoMovieArchetypeBed.IPlatformBuild,
    "sideBoardDrop" | "leastBase" | "handRoom"
  > = BED_BUILD.single,
): IAutoMovieModelDraw<AutoMovieArchetypeBed.Dimension> {
  const option = (
    of: AutoMovieArchetypeBed.Kind,
    bands: ReturnType<typeof publishedBands> = publishedBands(of),
  ): Option => ({
    limits: OPTIONS[of].limits,
    choices: {
      sizes: specimenChoice<AutoMovieArchetypeBed.Dimension>(
        params.sizes,
        bands,
        BED_UNITS,
        undefined,
        of === "mattress"
          ? {
              choices: { size: { value: params.size, options: MATTRESS_SIZES } },
              fixes: ["width", "length"],
            }
          : undefined,
      ),
    },
  });
  // A home bed has no height of its own: its author states any, and the range
  // of ordinary beds is for a seed alone.
  const chosen = params.height !== undefined && params.sizes !== "specimen";
  const platform = (of: "single" | "double"): Option => {
    const { height: ordinary, ...others } = publishedBands(of);
    return {
      ...option(of, chosen ? others : { height: ordinary, ...others }),
      limits: {
        ...OPTIONS[of].limits,
        footHeight: {
          unit: BED_UNITS.footHeight,
          minimum: build.handRoom,
          maximum: null,
          source: "The back of a hand goes under the lifted edge.",
        },
        ...(chosen
          ? {
              height: authoredLimit<AutoMovieArchetypeBed.Dimension>(
                BED_UNITS.height,
                "The mattress's top stands above the floor.",
              ),
            }
          : {}),
      },
    };
  };
  const {
    width,
    length,
    height,
    thickness,
    overallLength,
    overallWidth,
    litter,
    rail,
    gap,
    clearance,
    footHeight,
    mass,
  } = params;
  return {
    family: "bed",
    units: BED_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      width,
      length,
      height,
      thickness,
      overallLength,
      overallWidth,
      litter,
      rail,
      gap,
      clearance,
      footHeight,
      mass,
    },
    ...(footHeight === undefined
      ? {}
      : {
          constraints: [
            {
              terms: { height: 1, thickness: -1, footHeight: -1 },
              minimum: build.sideBoardDrop + build.leastBase,
              reason: "The base keeps its depth between feet and mattress.",
            },
          ],
        }),
    choices: {
      kind: {
        value: kind,
        options: {
          single: platform("single"),
          double: platform("double"),
          mattress: option("mattress"),
          hospital: option("hospital"),
          gurney: option("gurney"),
          crib: option("crib"),
          bunk: option("bunk"),
        },
      },
    },
  };
}

/** The published sizes of a kind; an estimate is the author's to state. */
function publishedBands(
  of: AutoMovieArchetypeBed.Kind,
): Partial<Record<AutoMovieArchetypeBed.Dimension, IAutoMovieModelBand>> {
  return Object.fromEntries(
    Object.entries(BED_BANDS[of]).filter(
      ([, band]) => !("provisional" in band && band.provisional),
    ),
  );
}
