import type { IAutoMovieEnvironmentTerrain, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";

/**
 * A still wood as data: its ground, the plants and rocks at its edge, the adult
 * that gives the scale, one sun and the cameras every review round repeats.
 *
 * World metres, `+Y` up. Plan places are world X and Z; each thing stands on the
 * ground's own height there.
 */
export interface IWoodStudy {
  /** The study's id, which prefixes everything placed. */
  id: string;

  /** The environment seed, which places the trees and shapes the ground. */
  seed: number;

  /** World place of the terrain's plan origin. */
  origin: IAutoMovieVector3;

  /** The ground and the trees planted on it. */
  terrain: IAutoMovieEnvironmentTerrain;

  /** The plants at the wood's edge. */
  plants: readonly IWoodStudy.IPlant[];

  /** The rocks at the wood's edge. */
  rocks: readonly IWoodStudy.IRock[];

  /**
   * Share of its height each rock is lowered into the ground.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  sink: number;

  /** The adult beside the nearest trunk. */
  figure: IWoodStudy.IFigure;

  /** The one sun, kept for every round. */
  sun: IWoodStudy.ISun;

  /** The cameras by view name, kept for every round. */
  views: Readonly<Record<string, IWoodStudy.IView<IAutoMovieVector3 | IWoodStudy.IApproach>>>;
}
export namespace IWoodStudy {
  /** A place on the ground and a heading. */
  export interface IPlace {
    /** World X, metres. */
    x: number;

    /** World Z, metres. */
    z: number;

    /** Heading about the standing axis, degrees; 0 faces `+Z`. */
    yaw: number;
  }

  /** One plant. */
  export interface IPlant extends IPlace {
    /** Its id in the study. */
    id: string;

    /** Its producer in `ArchetypeRegistry`. */
    producer: "createFlower" | "createGrass" | "createShrub";

    /** Authored mass in kilograms when the plant requires one. */
    mass?: number;

    /** The seed its free dimensions are drawn with. */
    seed: number;
  }

  /** One boulder. */
  export interface IRock extends IPlace {
    /** Its id in the study. */
    id: string;

    /** The seed that draws its form. */
    seed: number;

    /**
     * Its largest horizontal extent, metres.
     *
     * @exclusiveMinimum 0
     */
    diameter: number;
  }

  /** The standing adult. */
  export interface IFigure extends IPlace {
    /** Who stands there. */
    body: IPlaygroundComposition.Body;
  }

  /** A directional light on a sky. */
  export interface ISun {
    /**
     * Height above the horizon, degrees.
     *
     * @exclusiveMinimum 0
     * @maximum 90
     */
    elevation: number;

    /** Bearing it shines from, degrees about `+Y` from `+Z` toward `+X`. */
    azimuth: number;
  }

  /** A stored camera, whose eye is a world place unless `Position` says otherwise. */
  export interface IView<Position = IAutoMovieVector3> {
    /** The eye, world metres. */
    position: Position;

    /** The point looked at, world metres. */
    target: IAutoMovieVector3;
  }

  /**
   * An eye on the meadow that comes toward the wood along `-Z` and stops where the
   * first trunk is a given way off, wherever the planting put the trees.
   */
  export interface IApproach {
    /** World X, metres. */
    x: number;

    /** Height above the ground, metres. */
    height: number;

    /**
     * Plan distance from the nearest trunk's axis, metres.
     *
     * @exclusiveMinimum 0
     */
    distance: number;
  }
}
