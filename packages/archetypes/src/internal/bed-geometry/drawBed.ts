import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { BED_BANDS } from "./BED_BANDS";
import { BED_BUILD } from "./BED_BUILD";
import { BED_UNITS } from "./BED_UNITS";
import type { IBedInputs } from "./IBedInputs";
import { MATTRESS_SIZES } from "./MATTRESS_SIZES";
import { sum } from "../authored-measures/sum";

type Option = IAutoMovieModelOption<IBedInputs.Dimension>;

/** The sizes of each kind that no source gives, which the author states. */
const STATED: Readonly<
  Record<IBedInputs.Kind, readonly IBedInputs.Dimension[]>
> = {
  single: ["thickness", "mass"],
  double: ["thickness", "mass"],
  mattress: ["thickness", "mass"],
  hospital: ["thickness", "mass"],
  gurney: ["mass"],
  crib: ["mass"],
  bunk: ["thickness", "mass"],
};

/**
 * The dimensions of the bed family, published or a specimen's, and a loose
 * mattress's catalogue size. `build` says what a raised platform leaves under its
 * side boards and between its feet and its mattress.
 */
export function drawBed(
  kind: IBedInputs.Kind,
  params: IBedInputs,
  seed: number | undefined,
  build: Pick<
    IBedInputs.IPlatformBuild,
    "sideBoardDrop" | "leastBase" | "handRoom"
  > = BED_BUILD.single,
): IAutoMovieModelDraw<IBedInputs.Dimension> {
  const option = (
    of: IBedInputs.Kind,
    bands: (typeof BED_BANDS)[IBedInputs.Kind] = BED_BANDS[of],
  ): Option => ({
    limits: statedLimits(of),
    choices: {
      sizes: specimenChoice<IBedInputs.Dimension>(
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
  const chosen = params.height !== undefined;
  const platform = (of: "single" | "double"): Option => {
    const { height: ordinary, ...others } = BED_BANDS[of];
    return {
      ...option(of, chosen ? others : { height: ordinary, ...others }),
      limits: {
        ...statedLimits(of),
        footHeight: {
          unit: BED_UNITS.footHeight,
          minimum: build.handRoom,
          maximum: null,
          source: "The back of a hand goes under the lifted edge.",
        },
        ...(chosen
          ? {
              height: authoredLimit<IBedInputs.Dimension>(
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
              minimum: sum<never>(build.sideBoardDrop, build.leastBase),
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

/** The positive sizes a kind requires of its author. */
function statedLimits(
  of: IBedInputs.Kind,
): Partial<
  Record<
    IBedInputs.Dimension,
    IAutoMovieModelLimit<IBedInputs.Dimension>
  >
> {
  return Object.fromEntries(
    STATED[of].map((name) => [
      name,
      {
        required: true,
        unit: BED_UNITS[name],
        minimum: 0,
        open: "minimum",
        maximum: null,
        source: `A positive ${of} ${name} in ${BED_UNITS[name]}`,
      } satisfies IAutoMovieModelLimit<IBedInputs.Dimension>,
    ]),
  );
}
