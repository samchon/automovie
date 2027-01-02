import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentCollisionWorld,
  IAutoMovieGarmentCut,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieRigSolid,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IEnvironmentRidingPlace } from "../internal/rig-making/IEnvironmentRidingPlace";
import type { IMadeRig } from "../internal/rig-making/IMadeRig";
import type { IModelSource } from "../internal/rig-making/IModelSource";
import { anchoredSolid } from "../internal/rig-making/anchoredSolid";
import { attachedParts } from "../internal/rig-making/attachedParts";
import { dressingRig } from "../internal/rig-making/dressingRig";
import { environmentRig } from "../internal/rig-making/environmentRig";
import { garmentRig } from "../internal/rig-making/garmentRig";
import { modelDrawn } from "../internal/rig-making/modelDrawn";
import { modelRig } from "../internal/rig-making/modelRig";
import { partModelRig } from "../internal/rig-making/partModelRig";
import * as siteNamesModule from "../internal/rig-making/siteNames";

/**
 * Make the rig of a thing from what its owner compiled: the products of a model, the cut of a
 * garment, the layers of a dressing, or the fixed things of an environment.
 *
 * A made rig is not admitted yet. Whoever plays it admits it as a declared one.
 */
export namespace AutoMovieKinematicsRigMaking {
  /** A rig without the place in a file from which it is asked. */
  export type IMade = IMadeRig;

  /** One riding child place attached to a moving link of an environment rig. */
  export type IRidingPlace = IEnvironmentRidingPlace;

  /** The products of one model that a rig is made of. */
  export type ISource = IModelSource;

  /**
   * Resolve published names against the links of one generated rig. Pass escaped anchor
   * paths for an environment, or the model's contact names. Literal names take precedence.
   */
  export function siteNames(links: Iterable<string>, published: Iterable<string>): ReadonlyMap<string, string> {
    return siteNamesModule.siteNames(links, published);
  }

  /** A model as it is drawn, with the rig that was made of it. */
  export interface IDrawing {
    /** The products of the model that tell which part belongs to which link. */
    readonly source: Pick<
      AutoMovieKinematicsRigMaking.ISource,
      "entity" | "fixedParts" | "joints" | "lines"
    >;

    /** The rig of the model. Its solids are what the drawing is measured from. */
    readonly rig: Pick<AutoMovieKinematicsRigMaking.IMade, "links" | "loose">;

    /** The drawn model at rest. */
    readonly scene: Pick<IAutoMovieModel, "parts" | "rig">;
  }

  /**
   * Make the rig of a model from its products and from what the model states for its rig.
   *
   * Each part of the rig is made although another one failed. One answer holds the best rig and
   * every fault of the declaration. A positive sheet spacing without motion bounds carries
   * an estimate warning. With bounds the final triangles must meet the requested diameter.
   */
  export function model(source: ISource): IAutoMovieStagingResult<IMade, IMade> {
    return modelRig(source);
  }

  /**
   * Make the rig of a compiled part model, with its declared rolling bands. Its coordinates have
   * the numbers that the declaration gives them, also where the joint does not rest at 0.
   */
  export function partModel(
    compiled: IAutoMovieGeometryPartCompiled,
    extra?: {
      readonly fills?: IAutoMovieModelProducts["fills"];
      readonly omitMass?: boolean;
    },
  ): IAutoMovieStagingResult<IMade, IMade> {
    return partModelRig(compiled, extra);
  }

  /**
   * Make the rig of a garment that nobody wears: one loose sheet that lies folded together, its
   * closures open.
   *
   * A garment without a density is not sewn and has no rig. A site is called `<id>/<site>`.
   */
  export function garment(
    id: string,
    cut: IAutoMovieGarmentCut,
  ): IAutoMovieStagingResult<IMade, IMade | null> {
    return garmentRig(id, cut);
  }

  /**
   * Make the rig of a dressing: one loose sheet for each layer, where it lies on the neutral
   * wearer. A site is called `<layer>/<site>`.
   *
   * @param layers The fitted layers, the innermost first. One that is not sewn is left out with an error.
   */
  export function dressing(
    id: string,
    layers: readonly IAutoMovieModelProducts.ILayer[],
  ): IAutoMovieStagingResult<IMade, IMade> {
    return dressingRig(id, layers);
  }

  /**
   * Make the rig of an environment: a static ground link for fixed things and optional moving
   * riding-place links for child spaces carried by moving parts or ports. Its mass is unknown.
   */
  export function environment(
    id: string,
    world: IAutoMovieEnvironmentCollisionWorld,
    anchors: readonly IAutoMovieEnvironmentAnchor[],
    placements: readonly Pick<IAutoMovieEnvironment.IPlacement, "id" | "path" | "iterations" | "release">[] = [],
    ridingPlaces: readonly IRidingPlace[] = [],
  ): IMade {
    return environmentRig(id, world, anchors, placements, ridingPlaces);
  }

  /**
   * One fixed thing of an environment as a solid in the world.
   *
   * @param unknown The material of a thing that states none.
   */
  export function solid(
    shape: IAutoMovieEnvironmentCollisionShape,
    unknown: string,
  ): IAutoMovieRigSolid {
    return anchoredSolid(shape, unknown);
  }

  /**
   * Measure how far the surface of each link is drawn outside its solids, metres, by the id of
   * the link. A link without a solid or without a drawn part is left out. A part that moves by
   * itself does not count for its link.
   */
  export function drawn(
    { source, rig, scene }: IDrawing,
  ): Readonly<Record<string, number>> {
    return modelDrawn(
      source,
      rig.links,
      attachedParts(scene.parts, rig.loose ?? []),
      scene.rig ?? null,
    );
  }
}
