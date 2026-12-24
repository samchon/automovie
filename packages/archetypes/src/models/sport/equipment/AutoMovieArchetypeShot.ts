import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { SHOT_BANDS } from "../../../internal/sport-implements/SHOT_BANDS";
import { SHOT_REFERENCE } from "../../../internal/sport-implements/SHOT_REFERENCE";
import { SHOT_UNITS } from "../../../internal/sport-implements/SHOT_UNITS";
import { createShotArchetype } from "../../../internal/sport-implements/createShotArchetype";

/** Canonical producer and authoring contract for Shot. */
export namespace AutoMovieArchetypeShot {
  /**
   * The categories:
   *
   * - `men`: the men's shot, 110 to 130 mm across and 7.26 kg.
   * - `women`: the women's shot, 95 to 110 mm across and 4 kg.
   */
  export type Kind = "men" | "women";

  /** The affordance ids: `grip`, the shot as a hand holds it, at its centre. */
  export type Affordance = "grip";

  /**
   * The free dimensions:
   *
   * - `diameter`: metres.
   * - `mass`: kilograms; the reference is the least that the rule admits.
   */
  export type Dimension = "diameter" | "mass";

  /** What a shot weighs, by category, where the author states nothing. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<"mass", number>>>
  > = SHOT_REFERENCE;

  /**
   * The parameters: the category, and any free dimension the author states, inside
   * the rule's range or not.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    /** Which category. */
    kind: Kind;

    /** The model's id, unique in a scene; `shot` when absent. */
    id?: string;
  }

  /** Every category, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    men: true,
    women: true,
  });

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SHOT_UNITS;

  /** The band of each free dimension, by category. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = SHOT_BANDS;

  /**
   * A competition shot, the men's or the women's.
   *
   * It rests on the floor, its lowest point at the origin and its centre a
   * radius above it. `grip` is the shot as the putting hand holds it, at its
   * centre, its diameter the aperture: the put pushes it from the neck.
   *
   * @param params The category and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeShot.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeShot.Affordance,
    AutoMovieArchetypeShot.Dimension
  > {
    return createShotArchetype(params, seed);
  }
}
