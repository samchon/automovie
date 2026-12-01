import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeWearable } from "../AutoMovieArchetypeWearable";

/**
 * Admits four wearable measurement records and prepares their geometry
 * builders.
 */
export namespace WornPropDraw {
  /**
   * The worn props' kinds, documented on `AutoMovieArchetypeWearable.Kind`:
   * `watch`, `hat`, `spectacles` and `helmet` (a cycling helmet).
   */
  export type Kind = "watch" | "hat" | "spectacles" | "helmet";

  /** Estimated foam offset below the cycling helmet's top, 0.02 metres. */
  export const SHELL: number = 0.02;

  /**
   * The worn props' affordance ids: `hold`, where a hand takes the item to put
   * it on; `brace`, where a second hand takes it opposite the hold to put it
   * on with both hands, which only the helmet builds; `wear`, the socket that
   * seats on the head, nose or wrist; and `face`, the watch's upward dial,
   * which only the watch builds.
   */
  export type Affordance = "hold" | "brace" | "wear" | "face";

  /**
   * Width, depth and height describe each form's selected geometry in metres.
   * Mass records kilograms. The band table specifies the physical meaning of
   * each value for the kind.
   */
  export type Dimension = "width" | "depth" | "height" | "mass";

  /** Saved selector, optional scene ID and finite per-form measurement settings. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Selects the physical wearable and its measurement ranges. */
    kind: Kind;

    /** Scene object ID, defaulting to `wearable`. */
    id?: string;
  }

  /**
   * Prepared geometry builder and complete admitted measure record from one
   * draw.
   */
  export interface IPrepareResult<Id extends Affordance> {
    /** Empty wearable builder carrying the scene ID and shared draw provenance. */
    builder: AutoMovieArchetypeBuilder<Id, Dimension>;

    /** Complete finite width, depth, height and mass used by the named producer. */
    d: Record<Dimension, number>;
  }

  /**
   * Admit the dimensions for one saved wearable shape.
   *
   * @param kind Selector for the applicable measurement record.
   * @param params Optional ID and finite fixed values accepted by that record.
   * @param seed Numeric seed or undefined for the original band defaults.
   * @returns The four admitted dimensions and a builder using the same draw.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function prepare<Id extends Affordance>(
    kind: Kind,
    params: Omit<IParams, "kind">,
    seed?: number,
  ): IPrepareResult<Id> {
    const draw: AutoMovieArchetypeDrawSession<Dimension> =
      new AutoMovieArchetypeDrawSession<Dimension>(
        "wearable",
        AutoMovieArchetypeWearable.UNITS,
        seed,
        params,
      );
    const d: Record<Dimension, number> = draw.dimensions(
      AutoMovieArchetypeWearable.BANDS[kind],
    );
    const builder: AutoMovieArchetypeBuilder<Id, Dimension> =
      new AutoMovieArchetypeBuilder({
        material: "composite",
        acoustic: "plastic",
        id: params.id,
        name: kind,
        draw,
      });
    return { builder, d };
  }
}
