import {
  AutoMovieGeometryRandom,
  AutoMovieGeometrySpace,
  AutoMovieGeometryTransform,
} from "@automovie/geometry";
import { AutoMovieArchetypeEnvironment } from "@automovie/archetypes";

import type {
  IAutoMovieEnvironment,
  IAutoMovieInstanceSetDesign,
  IAutoMovieModel,
  IAutoMovieSurface,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ArchetypeRegistry } from "../archetypes/ArchetypeRegistry";
import type { SceneArchetype } from "./package/SceneArchetype";
import type { IWoodStudy } from "./structures/IWoodStudy";

/** Place a wood study's trees, plants, rocks and figure on its ground. */
export function prepareWoodStudy(study: IWoodStudy): prepareWoodStudy.IPlaced {
  const terrain = AutoMovieArchetypeEnvironment.terrain(
    study.terrain,
    AutoMovieGeometryRandom.deriveNumericSeed(study.seed, `${study.id}/terrain`),
  );
  if (!terrain.success) throw new Error(JSON.stringify(terrain.errors));
  const built = AutoMovieArchetypeEnvironment.create({
    id: study.id,
    seed: study.seed,
    frame: {
      position: { ...study.origin },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    entries: [{ id: "terrain", content: terrain.value }],
  });
  if (!built.success) throw new Error(JSON.stringify(built.errors));
  const environment: IAutoMovieEnvironment = built.value;
  const ground: IAutoMovieSurface | undefined = environment.stage.space?.surfaces.find(
    ({ id }: IAutoMovieSurface): boolean => id === `${study.id}/terrain/ground`,
  );
  if (ground === undefined) throw new Error(`Wood study "${study.id}" has no ground.`);
  const heightAt: (x: number, z: number) => number =
    AutoMovieGeometrySpace.prepareSurfaceHeightAt(ground);

  function place(site: IWoodStudy.IPlace, out: IAutoMovieVector3, lower: number): IAutoMovieTransform {
    const turn: number = (site.yaw * Math.PI) / 180;
    return AutoMovieGeometryTransform.facing(
      { x: site.x, y: heightAt(site.x, site.z) - lower, z: site.z },
      out,
      { x: Math.cos(turn), y: 0, z: -Math.sin(turn) },
    );
  }

  return {
    instanceSets: environment.runtime.world.instanceSets,
    models: new Map(
      environment.runtime.models.map(
        (model: IAutoMovieModel): readonly [string, IAutoMovieModel] => [model.id, model],
      ),
    ),
    heightAt,
    plants: study.plants.map(
      (plant: IWoodStudy.IPlant): prepareWoodStudy.IObject => ({
        id: plant.id,
        model: ArchetypeRegistry.build(plant.producer, { id: plant.id }, plant.seed),
        transform: place(plant, { x: 0, y: 1, z: 0 }, 0),
      }),
    ),
    rocks: study.rocks.map((rock: IWoodStudy.IRock): prepareWoodStudy.IObject => {
      const model: SceneArchetype.Model = ArchetypeRegistry.build(
        "createRock",
        { id: rock.id, kind: "boulder", diameter: rock.diameter },
        rock.seed,
      );
      const height: number = model.affordance("top").frame.translation.y;
      return {
        id: rock.id,
        model,
        transform: place(rock, normalAt(heightAt, rock.x, rock.z), study.sink * height),
      };
    }),
    figure: {
      x: study.figure.x,
      y: heightAt(study.figure.x, study.figure.z),
      z: study.figure.z,
    },
  };
}
export namespace prepareWoodStudy {
  /** A wood study with every place resolved, world metres. */
  export interface IPlaced {
    /** The planted trees. */
    instanceSets: readonly IAutoMovieInstanceSetDesign[];

    /** The trees' models by id. */
    models: ReadonlyMap<string, IAutoMovieModel>;

    /** The ground's height at a plan place. */
    heightAt: (x: number, z: number) => number;

    /** The plants at the edge. */
    plants: readonly IObject[];

    /** The rocks at the edge, lowered and turned onto the ground. */
    rocks: readonly IObject[];

    /** Where the adult stands. */
    figure: IAutoMovieVector3;
  }

  /** One placed model. */
  export interface IObject {
    /** Its id in the study. */
    id: string;

    /** The model at rest. */
    model: SceneArchetype.Model;

    /** Its root's world placement. */
    transform: IAutoMovieTransform;
  }
}

/**
 * The ground's upward normal, from the central difference of its heights over
 * `NORMAL_REACH` on each side.
 */
function normalAt(
  heightAt: (x: number, z: number) => number,
  x: number,
  z: number,
): IAutoMovieVector3 {
  return {
    x: heightAt(x - NORMAL_REACH, z) - heightAt(x + NORMAL_REACH, z),
    y: 2 * NORMAL_REACH,
    z: heightAt(x, z - NORMAL_REACH) - heightAt(x, z + NORMAL_REACH),
  };
}

/** Metres: the half-width of the largest boulder, so the slope read is the one under it. */
const NORMAL_REACH: number = 0.5;
