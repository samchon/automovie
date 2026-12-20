import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createEaselArchetype } from "../../../internal/handheld-accessories/createEaselArchetype";

/** Public operations for Auto Movie Archetype Easel. */
export namespace AutoMovieArchetypeEasel {
  /**
   * An easel standing on the floor with a canvas upright on it.
   *
   * The easel stands at the origin, the canvas' painted face toward `-Z`, where
   * the painter stands. `canvas` is that face, its outward normal (`+Y` of the
   * frame) toward `-Z` and its `X` along world `+X`, `width` across and `depth`
   * up, centred at `centre` above the floor.
   *
   * @param params Source, scene identity and specimen inputs.
   * @returns A model declaration with handling sites.
   */
  export function create(
    params: AutoMovieArchetypeEasel.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeEasel.Affordance,
    AutoMovieArchetypeEasel.Dimension
  > {
    return createEaselArchetype(params);
  }

  /**
   * The affordance id `canvas`: the canvas' painted face toward `-Z`, where the
   * painter stands, centred 1.35 m above the floor. Its `+Y` points out of the
   * face along `-Z` and its `+X` along the model's `+X`; it is 0.5 m across and
   * 0.6 m tall, the surface a brush's tip paints on.
   */
  export type Affordance = "canvas";

  /** The canvas' width, height and centre height, and the mass. */
  export type Dimension = "width" | "height" | "centre" | "mass";

  /** The scene id. */
  export interface IParams extends ISize {
    location: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `easel` when absent. */
    id?: string;
  }

  /** The easel's size, metres and kilograms. */
  export interface ISize {
    /** The canvas' width along `X`, metres. */
    width: number;

    /** The canvas' height along `Y`, metres. */
    height: number;

    /**
     * The height of the canvas' centre above the floor, metres, set for a
     * standing painter.
     */
    centre: number;

    /** The easel's and canvas' mass together, kilograms. */
    mass: number;
  }
}
