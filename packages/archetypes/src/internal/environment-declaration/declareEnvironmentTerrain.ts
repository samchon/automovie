import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieColor,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentGrade,
  IAutoMovieEnvironmentHeight,
  IAutoMovieEnvironmentPad,
  IAutoMovieEnvironmentPath,
  IAutoMovieEnvironmentPathPoint,
  IAutoMovieEnvironmentRelief,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieResult,
  IAutoMovieTerrainRecipe,
} from "@automovie/interface";

import { TERRAIN_SLOPE } from "./TERRAIN_SLOPE";
import { declareTerrainPlantings } from "./declareTerrainPlantings";

/** Bare, dry ground. */
const EARTH: string = "#85846a";

/** Still inland water. */
const WATER: string = "#618ca2";

/** The vertical error of the drawn ground, metres. */
const TOLERANCE: number = 0.01;

/** The shoulder of a pad or a shore, metres. */
const SHOULDER: number = 1;

/**
 * A terrain recipe as a declaration for the environment compiler, with the defaults
 * of `terrainEnvironmentArchetype` of automovie `aae68a6b2c`
 * (`terrain-grading/terrainEnvironmentArchetype.ts`).
 *
 * That one blended the ground back over the outer half of a shoulder, whatever the
 * difference in height. The compiler lets it return at a stated slope, so
 * {@link TERRAIN_SLOPE} stands where the author states none.
 *
 * @param recipe The parcel.
 * @param seed Draws the trees; the compiler draws the relief and their places from
 *   the environment's own.
 */
export function declareEnvironmentTerrain(
  recipe: IAutoMovieTerrainRecipe,
  seed?: number,
): IAutoMovieResult<
  IAutoMovieEnvironmentTerrain,
  IAutoMovieArchetypeError,
  null
> {
  return {
    success: true,
    value: {
      type: "terrain",
      width: recipe.size.width,
      depth: recipe.size.depth,
      relief: declareRelief(recipe.relief ?? { kind: "level" }),
      finish: finish(recipe.color, EARTH),
      tolerance: recipe.meshTolerance ?? TOLERANCE,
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
          grade: grade(pad, SHOULDER),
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
        grade: grade(water, SHOULDER),
        finish: finish(water.color, WATER),
      })),
      regions: Object.entries(recipe.regions ?? {}).map(([id, region]) => ({
        id,
        outline: { type: "polygon", vertices: region.outline },
        finish: finish(region.color, EARTH),
      })),
      holes: (recipe.holes ?? []).map((vertices, i) => ({
        id: `${i}`,
        outline: { type: "polygon", vertices },
      })),
      plantings: declareTerrainPlantings(recipe, seed ?? 0),
      amenities: Object.entries(recipe.amenities ?? {}).map(([id, at]) => ({
        id,
        at,
      })),
    },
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
        octaves: relief.kind === "rolling" ? 1 : (relief.octaves ?? 4),
        roughness:
          relief.kind === "rolling" ? 0.5 : (relief.roughness ?? 0.5),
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
  { shoulder, slope }: { shoulder?: number; slope?: number },
  standard?: number,
): IAutoMovieEnvironmentGrade {
  const rate: number = slope ?? TERRAIN_SLOPE;
  const width: number | undefined = shoulder ?? standard;
  return {
    ...(width === undefined ? {} : { shoulder: width }),
    cut: rate,
    fill: rate,
  };
}

function finish(
  color: IAutoMovieColor | undefined,
  standard: string,
): IAutoMovieEnvironmentFinish {
  return {
    color:
      color === undefined
        ? standard
        : AutoMovieGeometryMath.linearColorToSrgbHex(color),
  };
}
