import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { JAVELIN_BANDS } from "../../../internal/sport-implements/JAVELIN_BANDS";
import { JAVELIN_CORD_WIDTH } from "../../../internal/sport-implements/JAVELIN_CORD_WIDTH";
import { JAVELIN_REFERENCE } from "../../../internal/sport-implements/JAVELIN_REFERENCE";
import { JAVELIN_UNITS } from "../../../internal/sport-implements/JAVELIN_UNITS";
import { createJavelinArchetype } from "../../../internal/sport-implements/createJavelinArchetype";

/** Canonical producer and authoring contract for Javelin. */
export namespace AutoMovieArchetypeJavelin {
  /**
   * The categories:
   *
   * - `men`: the men's javelin, 800 g.
   * - `women`: the women's javelin, 600 g.
   */
  export type Kind = "men" | "women";

  /**
   * The affordance ids:
   *
   * - `grip`: the cord over the centre of gravity, taken from `-Z`.
   * - `point`: the tip, its `+Y` out of the javelin.
   */
  export type Affordance = "grip" | "point";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the point to the tail.
   * - `diameter`: the shaft's, at its thickest.
   * - `balance`: the centre of gravity's distance from the point.
   * - a {@link Shape}.
   */
  export type Dimension = Shape | "length" | "diameter" | "balance";

  /**
   * The figures that are the reference's unless the author states them, metres
   * unless stated:
   *
   * - `mass`: kilograms; the reference is the least that the rule admits.
   * - `cordWidth`: the grip's width along the shaft.
   * - `headLength`: the metal head's.
   * - `tip`, `end`: the diameters of the point and of the tail's end.
   * - `nose`, `headEnd`, `front`: the diameter as a share of the thickest, 0.15 m
   *   from the point, at the head's end and midway to the centre of gravity.
   * - `rear`, `tail`: the same midway from there to the tail and 0.15 m from it.
   */
  export type Shape =
    | "mass"
    | "cordWidth"
    | "headLength"
    | "tip"
    | "nose"
    | "headEnd"
    | "front"
    | "rear"
    | "tail"
    | "end";

  /** What such a figure is, by category, where the author states none. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<Shape, number>>>
  > = JAVELIN_REFERENCE;

  /**
   * The parameters: the category, and any free dimension the author states, inside
   * the rule's range or not.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    cordThickness: number;
    /** Which category. */
    kind: Kind;

    /** The model's id, unique in a scene; `javelin` when absent. */
    id?: string;
  }

  /** Every category, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    men: true,
    women: true,
  });

  /**
   * The cord's width along the shaft, metres, by category: the rule's 150 to
   * 160 mm and 140 to 150 mm, their middles.
   */
  export const CORD_WIDTH: Readonly<Record<Kind, number>> = JAVELIN_CORD_WIDTH;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = JAVELIN_UNITS;

  /** The band of each free dimension, by category. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = JAVELIN_BANDS;

  /**
   * A competition javelin, the men's or the women's.
   *
   * It stands on its point at the origin, the shaft straight up along `+Y` to
   * its tail. `grip` is the cord binding over the centre of gravity, where the
   * throwing hand closes, taken from `-Z`; `point` the metal tip, its `+Y`
   * running out of the javelin, which the throw leads with and the landing
   * plants.
   *
   * @param params The category and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeJavelin.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeJavelin.Affordance,
    AutoMovieArchetypeJavelin.Dimension
  > {
    return createJavelinArchetype(params, seed);
  }
}
