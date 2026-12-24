import {
  type AutoMovieVector3Tuple,
  type IAutoMovieBicubicAtlasTessellation64,
} from "@automovie/interface";

import type { IAutoMovieBicubicAtlasPlan64 } from "../../../geometry/surface/IAutoMovieBicubicAtlasPlan64";
import type {
  IAutoMovieBicubicAtlasRegistry64,
} from "../../../geometry/surface/IAutoMovieBicubicAtlasRegistry64";
import { emit as emitBicubicAtlas64 } from "../engineCurveBicubicAtlasEmit64/emit";
import { ATLAS_CORNERS } from "./ATLAS_CORNERS";
import { ATLAS_SIDES } from "./ATLAS_SIDES";
import { bicubicAtlasPlan64 } from "./bicubicAtlasPlan64";
import { bicubicAtlasRegistry64 } from "./bicubicAtlasRegistry64";

/** Stream a bicubic atlas's tessellation in chunks, then its summary. */
export function* tessellateBicubicAtlas64(
  input: IAutoMovieBicubicAtlasTessellation64.IInput,
): Generator<
  IAutoMovieBicubicAtlasTessellation64.IChunk,
  IAutoMovieBicubicAtlasTessellation64.ISummary,
  void
> {
  const prepared: IAutoMovieBicubicAtlasPlan64.IResult =
    bicubicAtlasPlan64(input, ATLAS_SIDES, ATLAS_CORNERS);
  const registered: IAutoMovieBicubicAtlasRegistry64.IResult =
    bicubicAtlasRegistry64(input, prepared, ATLAS_SIDES, ATLAS_CORNERS);
  const summary: IAutoMovieBicubicAtlasTessellation64.ISummary =
    yield* emitBicubicAtlas64(
      input,
      prepared,
      registered,
      ATLAS_SIDES,
      ATLAS_CORNERS,
    );
  return {
    ...summary,
    ...(input.retainPatchCoefficients
      ? {
          patchCoefficients: prepared.plans.flatMap(
            (
              plan: (typeof prepared.plans)[number],
              i: number,
            ): NonNullable<
              IAutoMovieBicubicAtlasTessellation64.ISummary["patchCoefficients"]
            > =>
              plan.grid.length === 4
                ? [
                    {
                      patch: input.patches[i]!.id,
                      gridMm: plan.grid.map(
                        (
                          row: number[][],
                        ): Readonly<AutoMovieVector3Tuple>[] =>
                          row.map(
                            (
                              p: number[],
                            ): Readonly<AutoMovieVector3Tuple> => [
                              p[0]!,
                              p[1]!,
                              p[2]!,
                            ],
                          ),
                      ),
                    },
                  ]
                : [],
          ),
        }
      : {}),
  };
}
