import { type AutoMovieVector3Tuple, type IAutoMovieBicubicAtlasPlan64, type IAutoMovieBicubicAtlasRegistry64, type IAutoMovieBicubicAtlasTessellation64 } from "@automovie/interface";
import { AutoMovieEngineCurveBicubicAtlasEmit64 } from "../../../geometry/AutoMovieEngineCurveBicubicAtlasEmit64";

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
    bicubicAtlasPlan64(
      input,
      ATLAS_SIDES,
      ATLAS_CORNERS,
    );
  const registered: IAutoMovieBicubicAtlasRegistry64.IResult =
    bicubicAtlasRegistry64(
      input,
      prepared,
      ATLAS_SIDES,
      ATLAS_CORNERS,
    );
  const summary: IAutoMovieBicubicAtlasTessellation64.ISummary =
    yield* AutoMovieEngineCurveBicubicAtlasEmit64.emit(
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

const ATLAS_SIDES: readonly (readonly number[])[] = [
  [0, 1, 2, 3],
  [3, 7, 11, 15],
  [12, 13, 14, 15],
  [0, 4, 8, 12],
];

const ATLAS_CORNERS: readonly (readonly [number, number, number])[] = [
  [0, 0, 0],
  [3, 1, 0],
  [15, 1, 1],
  [12, 0, 1],
];
