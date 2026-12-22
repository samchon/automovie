import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentGrade,
  IAutoMovieEnvironmentHeight,
  IAutoMovieEnvironmentPad,
  IAutoMovieEnvironmentPath,
  IAutoMovieEnvironmentPathPoint,
  IAutoMovieEnvironmentRelief,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieTerrainRecipe,
} from "@automovie/interface";

import { declareTerrainPlantings } from "./declareTerrainPlantings";

/** Bare, dry ground. */
const EARTH: string = "#85846a";

/** Still inland water. */
const WATER: string = "#618ca2";

/**
 * A terrain recipe as a declaration for the environment compiler, which draws the
 * relief, returns the ground from each graded area and places the trees.
 *
 * @param recipe The parcel.
 * @param seed Draws the trees; the compiler draws the relief and their places from
 *   the environment's own.
 */
export function declareEnvironmentTerrain(
  location: IAutoMovieCompilerLocation,
  recipe: IAutoMovieTerrainRecipe,
  seed?: number,
): IAutoMovieEnvironmentTerrain {
  return {
    type: "terrain",
    width: recipe.size.width,
    depth: recipe.size.depth,
    relief: declareRelief(recipe.relief ?? { kind: "level" }),
    finish: { color: recipe.color ?? EARTH },
    tolerance: recipe.meshTolerance,
    pads: Object.entries(recipe.pads ?? {}).map(
      ([id, pad]): IAutoMovieEnvironmentPad => ({
        id,
        area: {
          type: "outline",
          outline: { type: "polygon", vertices: pad.outline },
          ...(pad.at === undefined ? {} : { on: pad.at }),
        },
        ...(pad.height === undefined
          ? {}
          : { height: declareHeight(pad.height) }),
        grade: grade(pad),
        ...(pad.cut === true ? { open: true } : {}),
      }),
    ),
    paths: Object.entries(recipe.paths ?? {}).map(
      ([id, path]): IAutoMovieEnvironmentPath => ({
        id,
        points: path.points.map(
          (point): IAutoMovieEnvironmentPathPoint =>
            point.anchor === undefined
              ? { type: "local", x: point.x, z: point.z }
              : { type: "anchor", anchor: point.anchor },
        ),
        width: path.width,
        grade: grade(path),
        ...(path.maxSlope === undefined
          ? {}
          : { maximumSlope: path.maxSlope }),
      }),
    ),
    water: Object.entries(recipe.water ?? {}).map(([id, water]) => ({
      id,
      outline: { type: "polygon", vertices: water.outline },
      height: water.height,
      grade: grade(water),
      finish: { color: water.color ?? WATER },
    })),
    regions: Object.entries(recipe.regions ?? {}).map(([id, region]) => ({
      id,
      outline: { type: "polygon", vertices: region.outline },
      finish: { color: region.color },
    })),
    holes: (recipe.holes ?? []).map((vertices, i) => ({
      id: `${i}`,
      outline: { type: "polygon", vertices },
    })),
    plantings: declareTerrainPlantings(location, recipe, seed),
    amenities: Object.entries(recipe.amenities ?? {}).map(([id, at]) => ({
      id,
      at,
    })),
  };
}

function declareRelief(
  relief: IAutoMovieTerrainRecipe.IRelief,
): IAutoMovieEnvironmentRelief {
  const height: number = relief.height ?? 0;
  switch (relief.kind) {
    case "level":
      return { type: "plane", height };
    case "plane":
      return { type: "plane", height, ...relief.slope };
    case "rolling":
    case "noise":
      return {
        type: "noise",
        height,
        amplitude: relief.amplitude,
        wavelength: relief.wavelength,
        // One octave has no ratio to the next, and the noise still states one.
        octaves: relief.kind === "rolling" ? 1 : relief.octaves,
        roughness: relief.kind === "rolling" ? 0.5 : relief.roughness,
      };
  }
}

function declareHeight(
  height: IAutoMovieTerrainRecipe.Height,
): IAutoMovieEnvironmentHeight {
  if (typeof height === "number") return { type: "local", height };
  return height.anchor === undefined
    ? { type: "local", height: height.height }
    : { type: "anchor", anchor: height.anchor };
}

/**
 * A shoulder and the slope beyond it. A path's absent shoulder is left to the
 * compiler, which makes it half the path's width.
 */
function grade(
  { shoulder, slope }: { shoulder?: number; slope: number },
): IAutoMovieEnvironmentGrade {
  return {
    ...(shoulder === undefined ? {} : { shoulder }),
    cut: slope,
    fill: slope,
  };
}
