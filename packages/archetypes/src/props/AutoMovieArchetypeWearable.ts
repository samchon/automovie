import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { WornPropDraw } from "./internal/WornPropDraw";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { WornPropDrawData } from "./internal/WornPropDrawData";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeWatch } from "./AutoMovieArchetypeWatch";
import { AutoMovieArchetypeHat } from "./AutoMovieArchetypeHat";
import { AutoMovieArchetypeSpectacles } from "./AutoMovieArchetypeSpectacles";
import { AutoMovieArchetypeCyclingHelmet } from "./AutoMovieArchetypeCyclingHelmet";

/** Replays saved watches, hats, spectacles and cycling helmets. */
export namespace AutoMovieArchetypeWearable {
  /**
   * Build the named wearable selected by a saved recipe.
   *
   * @param params Saved kind, optional scene ID and measurement overrides
   *   admitted by that shape. The default ID is `wearable`.
   * @param seed Numeric seed for omitted measurements. Omit it for the recorded
   *   band defaults.
   * @returns The wearable in its authored local frame with its holding and
   *   wearing sites. A watch also has a readable dial.
   * @throws {AutoMovieArchetypeRefusal} If the kind or fixed value is
   *   inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeWearable.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeWearable.Affordance,
    AutoMovieArchetypeWearable.Dimension
  > {
    const kind: AutoMovieArchetypeWearable.Kind = params.kind;

    // The saved input spans every variant. The selected producer checks its original recipe.
    return AutoMovieArchetypeWearable.PRODUCERS[kind](params, seed);
  }

  /**
   * The kinds, each built by its own producer: `watch`, a wristwatch
   * (`AutoMovieArchetypeWatch`), `hat` (`AutoMovieArchetypeHat`), `spectacles`
   * (`AutoMovieArchetypeSpectacles`) and `helmet`, a cycling helmet
   * (`AutoMovieArchetypeCyclingHelmet`).
   */
  export type Kind = WornPropDraw.Kind;

  /** Accepted saved selectors in gallery order. */
  export const KINDS: readonly WornPropDraw.Kind[] = [
    "watch",
    "hat",
    "spectacles",
    "helmet",
  ];

  /**
   * Authored thickness of the watch strap, hat brim and spectacle frame, 0.004
   * metres.
   */
  export const THIN: number = 0.004;

  /** Authored width of the straight watch strap, 0.02 metres. */
  export const STRAP: number = 0.02;

  /**
   * The affordance ids across the four kinds; each kind's own producer states
   * its places:
   *
   * - `hold`: where a hand takes the item to put it on or take it off: a hat's
   *   brim or a helmet's side wall on its right, the spectacles' bridge at the
   *   front, or a watch's case side.
   * - `brace`: a helmet's left side wall, where the second hand takes it
   *   opposite the hold to put it on with both hands; only the helmet has it.
   * - `wear`: the socket that seats on the body: the crown's inside onto the
   *   head, facing down, for a hat or helmet; the bridge's back onto the nose
   *   for spectacles; the strap's inside onto the wrist for a watch.
   * - `face`: a watch's dial, facing up, which the wearer reads; only the watch
   *   has it.
   */
  export type Affordance = WornPropDraw.Affordance;

  /**
   * Three geometric measures in metres and whole mass in kilograms. Width,
   * depth and height describe the selected model's physical shape.
   */
  export type Dimension = WornPropDraw.Dimension;

  /** Units shared by the four wearable measurement records. */
  export const UNITS: Readonly<
    Record<WornPropDraw.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    depth: "m",
    height: "m",
    mass: "kg",
  };

  /** Saved kind, optional scene ID and measurements admitted by that shape. */
  export type IParams = WornPropDraw.IParams;

  /** Applicable width, depth, height and mass ranges for each saved shape. */
  export const BANDS: Readonly<
    Record<
      WornPropDraw.Kind,
      Readonly<Record<WornPropDraw.Dimension, IAutoMovieArchetypeBand>>
    >
  > = {
    watch: {
      width: AutoMovieArchetypeBand.metres(
        0.0352,
        0.0382,
        WornPropDrawData.CASIO,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.2,
        0.24,
        `the strap's length: ${WornPropDrawData.UNREAD}`,
        true,
      ),
      height: AutoMovieArchetypeBand.metres(
        0.0085,
        0.0085,
        WornPropDrawData.CASIO,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.021,
        0.021,
        WornPropDrawData.CASIO,
      ),
    },
    hat: {
      width: AutoMovieArchetypeBand.metres(
        (20.25 * AutoMovieArchetypeUnits.INCH) / Math.PI +
          2 * 2 * AutoMovieArchetypeUnits.INCH,
        (22.25 * AutoMovieArchetypeUnits.INCH) / Math.PI +
          2 * 4.125 * AutoMovieArchetypeUnits.INCH,
        `${WornPropDrawData.STETSON}: a head's round as a circle's across and a brim on either side`,
      ),
      depth: AutoMovieArchetypeBand.metres(
        (20.25 * AutoMovieArchetypeUnits.INCH) / Math.PI,
        (22.25 * AutoMovieArchetypeUnits.INCH) / Math.PI,
        `${WornPropDrawData.STETSON}: the head's round as a circle's across`,
      ),
      height: AutoMovieArchetypeBand.metres(
        3.75 * AutoMovieArchetypeUnits.INCH,
        4.5 * AutoMovieArchetypeUnits.INCH,
        WornPropDrawData.STETSON,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.08,
        0.2,
        `the hat's weight: ${WornPropDrawData.UNREAD}`,
        true,
      ),
    },
    spectacles: {
      width: AutoMovieArchetypeBand.metres(
        0.122,
        0.122,
        `${WornPropDrawData.RAYBAN}: two lenses and the bridge; the rims' width outside them ${WornPropDrawData.UNREAD}`,
      ),
      depth: AutoMovieArchetypeBand.metres(0.15, 0.15, WornPropDrawData.RAYBAN),
      height: AutoMovieArchetypeBand.metres(
        0.041,
        0.041,
        WornPropDrawData.RAYBAN,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.02,
        0.04,
        `the frame's weight: ${WornPropDrawData.UNREAD}`,
        true,
      ),
    },
    helmet: {
      width: AutoMovieArchetypeBand.metres(
        0.2,
        0.22,
        WornPropDrawData.HELMET,
        true,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.26,
        0.28,
        WornPropDrawData.HELMET,
        true,
      ),
      height: AutoMovieArchetypeBand.metres(
        0.14,
        0.16,
        WornPropDrawData.HELMET,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.22,
        0.3,
        WornPropDrawData.HELMET,
        true,
      ),
    },
  };

  /** Maps each saved selector to its narrow named authoring factory. */
  export const PRODUCERS = {
    watch: AutoMovieArchetypeWatch.create,
    hat: AutoMovieArchetypeHat.create,
    spectacles: AutoMovieArchetypeSpectacles.create,
    helmet: AutoMovieArchetypeCyclingHelmet.create,
  } as const satisfies Readonly<
    Record<AutoMovieArchetypeWearable.Kind, unknown>
  >;
}
