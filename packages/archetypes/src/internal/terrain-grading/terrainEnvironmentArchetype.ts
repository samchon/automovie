import type { IAutoMovieEnvironmentItem } from "@automovie/interface";
import {
  AutoMovieEngineMath,
  AutoMovieEngineProductionValidation,
  AutoMovieEngineSpace,
} from "@automovie/engine";
import type {
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentModule,
  IAutoMovieFootprint,
  IAutoMovieHeightRule,
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieTerrainRecipe,
  IAutoMovieTransform,
  IAutoMovieConstraintError,
  IAutoMovieConstraintValidation,
  IAutoMovieVector3,
  IAutoMovieWorldRoute,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import type { ITerrainBase } from "./ITerrainBase";
import type { ITerrainGradePath } from "./ITerrainGradePath";
import type { ITerrainGrades } from "./ITerrainGrades";
import type { ITerrainSurface } from "./ITerrainSurface";
import { TERRAIN_EARTH } from "./TERRAIN_EARTH";
import { TERRAIN_MESH_TOLERANCE } from "./TERRAIN_MESH_TOLERANCE";
import { TERRAIN_WATER } from "./TERRAIN_WATER";
import { admitTerrainRoute } from "./admitTerrainRoute";
import { frameTerrainRouteEnd } from "./frameTerrainRouteEnd";
import { prepareTerrainBase } from "./prepareTerrainBase";
import { prepareTerrainGrades } from "./prepareTerrainGrades";
import { selectTerrainHeight } from "./selectTerrainHeight";
import { splitTerrainWorldSurface } from "./splitTerrainWorldSurface";
import { terrainTrees } from "./terrainTrees";
import { terrainWoods } from "./terrainWoods";

/** Create a world-aligned terrain module with named placement and route frames. */
export function terrainEnvironmentArchetype(
  recipe: IAutoMovieTerrainRecipe,
): IAutoMovieEnvironmentItem["use"] {
  return (
    context: IAutoMovieEnvironmentModule.IContext,
  ): IAutoMovieEnvironmentModule.IResult => {
    const origin: IAutoMovieVector3 = context.frame.translation;
    const { x, y, z, w }: IAutoMovieTransform["rotation"] =
      context.frame.rotation;
    if (x !== 0 || y !== 0 || z !== 0 || Math.abs(w) !== 1)
      throw new Error(
        `Terrain "${context.id}" must be placed without rotation in the world-aligned plan.`,
      );
    const { width, depth }: IAutoMovieTerrainRecipe.ISize = recipe.size;
    const right: number = origin.x + width;
    const far: number = origin.z + depth;
    const tolerance: number = recipe.meshTolerance ?? TERRAIN_MESH_TOLERANCE;
    if (right <= origin.x || far <= origin.z || tolerance <= 0)
      throw new Error(
        `Terrain "${context.id}" requires a representable positive extent and mesh tolerance.`,
      );

    const base: ITerrainBase = prepareTerrainBase(context, recipe);
    const prepared = prepareTerrainGrades(
      context,
      recipe,
      base.sample,
    );
    if (!prepared.success) return prepared;
    const grades: ITerrainGrades = prepared.value;
    const rule: IAutoMovieHeightRule = selectTerrainHeight(
      context,
      recipe,
      tolerance,
      base,
      grades,
    );
    function ring(
      points: readonly IAutoMovieTerrainRecipe.IXzPoint[],
    ): IAutoMovieVector3[] {
      return points.map(
        ({ x, z }: IAutoMovieTerrainRecipe.IXzPoint): IAutoMovieVector3 => ({
          x: origin.x + x,
          y: 0,
          z: origin.z + z,
        }),
      );
    }
    const outer: IAutoMovieVector3[] = ring([
      { x: 0, z: 0 },
      { x: width, z: 0 },
      { x: width, z: depth },
      { x: 0, z: depth },
    ]);
    const landHoles: IAutoMovieVector3[][] = [
      ...(recipe.holes ?? []).map(ring),
      ...grades.cuts,
    ];
    const inlays: ITerrainSurface[] = Object.entries(
      recipe.regions ?? {},
    ).map(
      ([name, region]: [
        string,
        IAutoMovieTerrainRecipe.IRegion,
      ]): ITerrainSurface => ({
        id: `${context.id}/regions/${name}`,
        kind: "floor",
        polygon: ring(region.outline),
        height: rule,
        color: region.color,
      }),
    );
    const water: ITerrainSurface[] = Object.entries(recipe.water ?? {}).map(
      ([name, feature]: [
        string,
        IAutoMovieTerrainRecipe.IWater,
      ]): ITerrainSurface => ({
        id: `${context.id}/water/${name}`,
        kind: "floor",
        polygon: ring(feature.outline),
        height: { kind: "constant", value: origin.y + feature.height },
        color:
          feature.color ??
          AutoMovieEngineMath.srgbHexToLinearColor(TERRAIN_WATER),
      }),
    );
    landHoles.push(
      ...water.map(
        (surface: IAutoMovieSurface): IAutoMovieVector3[] => surface.polygon,
      ),
    );
    const ground: ITerrainSurface = {
      id: `${context.id}/ground`,
      kind: "floor",
      polygon: outer,
      holes: [
        ...landHoles,
        ...inlays.map(
          (surface: IAutoMovieSurface): IAutoMovieVector3[] =>
            surface.polygon,
        ),
      ],
      height: rule,
      color:
        recipe.color ?? AutoMovieEngineMath.srgbHexToLinearColor(TERRAIN_EARTH),
    };
    const surfaces: ITerrainSurface[] = [ground, ...inlays, ...water];
    const space: IAutoMovieSpace = {
      id: context.id,
      surfaces,
      walkable: [
        ground.id,
        ...inlays.map((surface: IAutoMovieSurface): string => surface.id),
      ],
    };
    const validation: IAutoMovieConstraintValidation =
      AutoMovieEngineProductionValidation.validateSpace({ space });
    if (validation.success === false) {
      const failure: IAutoMovieConstraintError = validation.errors[0]!;
      throw new Error(
        `Terrain "${context.id}" ${failure.path}: ${failure.expected}.`,
      );
    }
    const land: IAutoMovieFootprint = AutoMovieEngineSpace.surfaceFootprint({
      ...ground,
      holes: landHoles,
    });
    const anchors: Record<string, IAutoMovieTransform> = Object.create(null);
    const routes: IAutoMovieWorldRoute[] = grades.paths.map(
      (path: ITerrainGradePath): IAutoMovieWorldRoute => {
        admitTerrainRoute(path, land, rule);
        anchors[`paths/${path.name}/start`] = frameTerrainRouteEnd(
          path,
          rule,
          0,
          1,
        );
        anchors[`paths/${path.name}/end`] = frameTerrainRouteEnd(
          path,
          rule,
          path.points.length - 1,
          -1,
        );
        return {
          id: path.id,
          waypoints: path.points.map(
            ({
              x: px,
              z: pz,
            }: IAutoMovieVector3): { x: number; z: number } => ({
              x: px,
              z: pz,
            }),
          ),
          allowedFormationWidth: path.radius * 2,
        };
      },
    );
    const contains: (x: number, z: number) => boolean =
      AutoMovieEngineSpace.prepareFootprintContains(land);
    const heightAt: (x: number, z: number) => number =
      AutoMovieEngineSpace.prepareSurfaceHeightAt({ height: rule });
    for (const [name, { x, z }] of Object.entries(recipe.amenities ?? {})) {
      const wx: number = origin.x + x;
      const wz: number = origin.z + z;
      if (!contains(wx, wz))
        throw new Error(
          `Terrain amenity "${context.id}/amenities/${name}" must rest on parcel land.`,
        );
      anchors[`amenities/${name}`] = {
        ...context.frame,
        translation: {
          x: wx,
          y: heightAt(wx, wz),
          z: wz,
        },
      };
    }
    const trees: ReturnType<typeof terrainTrees> = terrainTrees(
      context,
      recipe,
      rule,
      grades.protectedArea,
    );
    const woods: ReturnType<typeof terrainWoods> = terrainWoods(
      context,
      recipe,
      rule,
      grades.protectedArea,
    );
    const value: IAutoMovieEnvironmentContribution = {
      anchors,
      spaces: [space],
      routes,
      surfaces: surfaces.flatMap(
        (surface: ITerrainSurface): IAutoMovieWorldSurface[] =>
          splitTerrainWorldSurface(
            surface,
            space.walkable.includes(surface.id),
          ),
      ),
      instanceSets: [...trees.instanceSets, ...woods.instanceSets],
      models: [...trees.models, ...woods.models],
    };
    return { success: true, value, warnings: prepared.warnings };
  };
}
