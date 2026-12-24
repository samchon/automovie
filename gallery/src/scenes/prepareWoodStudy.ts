import { AutoMovieArchetypeEnvironment } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieError,
  IAutoMovieInstanceSetDesign,
  IAutoMovieModel,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ArchetypeRegistry } from "../archetypes/ArchetypeRegistry";
import type { SceneArchetype } from "./package/SceneArchetype";
import type { IWoodStudy } from "./structures/IWoodStudy";

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/scenes/prepareWoodStudy.ts",
  line: 1,
  column: 1,
};

/** Place a wood study's trees, plants, rocks, figure and cameras on its ground. */
export function prepareWoodStudy(
  study: IWoodStudy,
  compiler?: AutoMovieCompiler,
): prepareWoodStudy.IPlaced {
  const declaration = AutoMovieArchetypeEnvironment.create({
    id: study.id,
    location: LOCATION,
    seed: study.seed,
    frame: {
      position: { ...study.origin },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    entries: [{ type: "place", id: "terrain", location: LOCATION, content: study.terrain }],
  });
  const owned = compiler === undefined;
  const session = compiler ?? new AutoMovieCompiler();
  let heightAt: (x: number, z: number) => number;
  const instanceSets: IAutoMovieInstanceSetDesign[] = [];
  const models: Map<string, IAutoMovieModel> = new Map();
  const errors: IAutoMovieError[] = [];
  function read<Value>(result: IAutoMovieResult<Value, IAutoMovieError, Value | null>): Value {
    if (result.success) return result.value;
    if (result.value === null) throw new Error(JSON.stringify(result.errors));
    errors.push(...result.errors);
    return result.value;
  }
  let plants: prepareWoodStudy.IObject[];
  let rocks: prepareWoodStudy.IObject[];
  try {
    const compiled = read(session.environment.compile(declaration));
    const spaceId: string = `${study.id}/terrain`;
    const reader = read(session.environment.prepare({ environment: compiled, anchors: [], spaces: [spaceId] }));
    heightAt = (x: number, z: number): number => {
      const sample = reader.read({ spaceId, x, z });
      if (!sample.success) throw new Error(JSON.stringify(sample.errors));
      if (sample.value === null)
        throw new Error(`Wood study "${study.id}" has no ground at (${x}, ${z}).`);
      return sample.value.height;
    };
    for (const set of read(session.environment.instances(compiled))) {
      for (const proto of set.prototypes) {
        const modelId: string = proto.model.model.id;
        if (models.has(modelId)) continue;
        models.set(modelId, read(session.model.product(proto.model, { type: "scene" })));
      }
      const firstModel: string = set.prototypes[0]?.model.model.id ?? set.path.join("/");
      instanceSets.push({
        id: set.path.join("/"),
        model: firstModel,
        prototypes: set.prototypes.map((proto) => ({
          id: proto.id,
          model: proto.model.model.id,
          weight: 1,
        })),
        count: set.transforms.length,
        layout: {
          kind: "explicit",
          transforms: set.transforms.map((t) => ({ ...t })),
        },
        anchor: { ...set.frame.position },
        facingDeg: 0,
        seed: 0,
        variation: {
          scale: { min: 1, max: 1 },
          palette: ["#ffffff"],
          tint: true,
          traits: [],
        },
      });
    }

    function place(site: IWoodStudy.IPlace, out: IAutoMovieVector3, lower: number): IAutoMovieTransform {
      const turn: number = (site.yaw * Math.PI) / 180;
      return AutoMovieGeometryTransform.facing(
        { x: site.x, y: heightAt(site.x, site.z) - lower, z: site.z },
        out,
        { x: Math.cos(turn), y: 0, z: -Math.sin(turn) },
      );
    }

    plants = study.plants.map(
      (plant: IWoodStudy.IPlant): prepareWoodStudy.IObject => ({
        id: plant.id,
        model: read(ArchetypeRegistry.prepare(
          plant.producer,
          plant.mass === undefined ? { id: plant.id } : { id: plant.id, mass: plant.mass },
          plant.seed,
          session,
        )),
        transform: place(plant, { x: 0, y: 1, z: 0 }, 0),
      }),
    );
    rocks = study.rocks.map((rock: IWoodStudy.IRock): prepareWoodStudy.IObject => {
      const model: SceneArchetype.Model = read(ArchetypeRegistry.prepare(
        "createRock",
        {
          id: rock.id,
          kind: "boulder",
          diameter: rock.diameter,
          form: "irregular",
          outline: rock.seed.toString(16).padStart(16, "0"),
        },
        rock.seed,
        session,
      ));
      const height: number = model.affordance("top").frame.translation.y;
      return {
        id: rock.id,
        model,
        transform: place(rock, normalAt(heightAt, rock.x, rock.z), study.sink * height),
      };
    });
  } finally {
    if (owned) session.close();
  }

  return {
    errors,
    instanceSets,
    models,
    heightAt,
    plants,
    rocks,
    figure: {
      x: study.figure.x,
      y: heightAt(study.figure.x, study.figure.z),
      z: study.figure.z,
    },
    views: Object.fromEntries(Object.entries(study.views).map(
      ([name, { position, target }]): [string, IWoodStudy.IView] => [name, {
        position: "distance" in position ? approach(instanceSets, heightAt, position) : position,
        target,
      }],
    )),
  };
}
export namespace prepareWoodStudy {
  /** A wood study with every place resolved, world metres. */
  export interface IPlaced {
    /** What is wrong with the ground and the models; empty when nothing is. */
    errors: readonly IAutoMovieError[];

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

    /** The cameras by view name. */
    views: Readonly<Record<string, IWoodStudy.IView>>;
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
 * Where an eye that comes along `-Z` first has a trunk at its distance: the
 * farthest `+Z` crossing of its line with the circles of that radius about the
 * trunks.
 */
function approach(
  sets: readonly IAutoMovieInstanceSetDesign[],
  heightAt: (x: number, z: number) => number,
  { x, height, distance }: IWoodStudy.IApproach,
): IAutoMovieVector3 {
  let z: number = -Infinity;
  for (const { anchor, layout } of sets) {
    if (layout.kind !== "explicit") continue;
    for (const { translation } of layout.transforms) {
      const aside: number = anchor.x + translation.x - x;
      if (Math.abs(aside) > distance) continue;
      z = Math.max(z, anchor.z + translation.z + Math.sqrt(distance ** 2 - aside ** 2));
    }
  }
  return { x, y: heightAt(x, z) + height, z };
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
