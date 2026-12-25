import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { WORN_PROP_DRAW_BANDS } from "../../../internal/wearable-geometry/WORN_PROP_DRAW_BANDS";
import { WORN_PROP_DRAW_KINDS } from "../../../internal/wearable-geometry/WORN_PROP_DRAW_KINDS";
import { WORN_PROP_DRAW_UNITS } from "../../../internal/wearable-geometry/WORN_PROP_DRAW_UNITS";
import type { WornPropDrawAffordance } from "../../../internal/wearable-geometry/WornPropDrawAffordance";
import type { WornPropDrawDimension } from "../../../internal/wearable-geometry/WornPropDrawDimension";
import type { WornPropDrawKind } from "../../../internal/wearable-geometry/WornPropDrawKind";
import { createWearableArchetype } from "../../../internal/wearable-geometry/createWearableArchetype";
import { AutoMovieArchetypeWatch } from "../instrument/AutoMovieArchetypeWatch";
import { AutoMovieArchetypeCyclingHelmet } from "./AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeHat } from "./AutoMovieArchetypeHat";
import { AutoMovieArchetypeSpectacles } from "./AutoMovieArchetypeSpectacles";

/** Replays saved watches, hats, spectacles and cycling helmets. */
export namespace AutoMovieArchetypeWearable {
  /**
   * Build the named wearable selected by a saved recipe.
   *
   * @param params Saved kind, optional scene ID and measurement overrides
   *   admitted by that shape. The default ID is `wearable`.
   * @param seed Stream for remaining catalogue dimensions.
   * @returns A wearable declaration.
   */
  export function create(
    params: AutoMovieArchetypeWearable.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWearable.Affordance,
    AutoMovieArchetypeWearable.Dimension
  > {
    return createWearableArchetype(params, seed);
  }

  /**
   * The kinds, each built by its own producer: `watch`, a wristwatch
   * (`AutoMovieArchetypeWatch`), `hat` (`AutoMovieArchetypeHat`), `spectacles`
   * (`AutoMovieArchetypeSpectacles`) and `helmet`, a cycling helmet
   * (`AutoMovieArchetypeCyclingHelmet`).
   */
  export type Kind = WornPropDrawKind;

  /** The accepted selectors. */
  export const KINDS: readonly Kind[] = WORN_PROP_DRAW_KINDS;

  /**
   * The affordance ids across the four kinds; each kind's own producer states
   * its places:
   *
   * - `grip`: where a hand takes the item to put it on or take it off: a hat's
   *   brim or a helmet's side wall on its right, the spectacles' bridge at the
   *   front, or a watch's case side.
   * - `supportGrip`: a helmet's left side wall, where the second hand takes it
   *   opposite the grip to put it on with both hands; only the helmet has it.
   * - `wear`: the socket that seats on the body: the crown's inside onto the
   *   head, facing down, for a hat or helmet; the bridge's back onto the nose
   *   for spectacles; the strap's inside onto the wrist for a watch.
   * - `face`: a watch's dial, facing up, which the wearer reads; only the watch
   *   has it.
   */
  export type Affordance = WornPropDrawAffordance;

  /**
   * Three geometric measures in metres and whole mass in kilograms. Width,
   * depth and height describe the selected model's physical shape.
   */
  export type Dimension = WornPropDrawDimension;

  /** Units shared by the four wearable measurement records. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = WORN_PROP_DRAW_UNITS;

  /** Saved kind, optional scene ID and measurements admitted by that shape. */
  export type IParams =
    | ({ kind: "helmet" } & AutoMovieArchetypeCyclingHelmet.IParams)
    | ({ kind: "hat" } & AutoMovieArchetypeHat.IParams)
    | ({ kind: "spectacles" } & AutoMovieArchetypeSpectacles.IParams)
    | ({ kind: "watch" } & AutoMovieArchetypeWatch.IParams);

  /** Applicable width, depth, height and mass ranges for each saved shape. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = WORN_PROP_DRAW_BANDS;

  /** Maps each saved selector to its narrow named authoring factory. */
  export const PRODUCERS = {
    watch: AutoMovieArchetypeWatch.create,
    hat: AutoMovieArchetypeHat.create,
    spectacles: AutoMovieArchetypeSpectacles.create,
    helmet: AutoMovieArchetypeCyclingHelmet.create,
  } as const satisfies Readonly<Record<Kind, unknown>>;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
