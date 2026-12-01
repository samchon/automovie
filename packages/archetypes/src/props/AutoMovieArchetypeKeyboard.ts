import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeLaptop } from "./AutoMovieArchetypeLaptop";
import { KeyboardHardware } from "./internal/KeyboardHardware";
import { ArchetypeDraw } from "../core/internal/ArchetypeDraw";
import { createLaptop } from "./internal/createLaptop";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";

/** Public operations for Auto Movie Archetype Keyboard. */
export namespace AutoMovieArchetypeKeyboard {
  /**
   * Reads a saved desktop keyboard or laptop recipe.
   *
   * @param params The saved kind, model and optional identifier.
   * @param seed The seed used by the selected producer.
   * @returns An input device with its original contact frames.
   * @throws {AutoMovieArchetypeRefusal} For an unsupported model or any
   *   dimension override.
   */
  export function create(
    params: AutoMovieArchetypeKeyboard.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeKeyboard.Affordance,
    AutoMovieArchetypeKeyboard.Dimension
  > {
    const kind: AutoMovieArchetypeKeyboard.Kind = params.kind;

    // The saved model union is wider than each producer's model table.
    // The saved input spans every variant, so each variant narrows its own kind
    // and model against the lists it makes before it draws.
    const variants: Readonly<
      Record<
        AutoMovieArchetypeKeyboard.Kind,
        (
          params: AutoMovieArchetypeKeyboard.IParams,
          seed?: number,
        ) => AutoMovieArchetype<
          AutoMovieArchetypeKeyboard.Affordance,
          AutoMovieArchetypeKeyboard.Dimension
        >
      >
    > = {
      keyboard: (p, s) =>
        AutoMovieArchetypeDesktopKeyboard.create(
          {
            ...p,
            model: ArchetypeDraw.admit("keyboard", "model", p.model, [
              "numericKeypad",
              "touchId",
            ] as const),
          },
          s,
        ),
      laptop: (p, s) =>
        createLaptop(
          {
            ...p,
            model: ArchetypeDraw.admit("keyboard", "model", p.model, [
              "air13",
              "air15",
            ] as const),
          },
          s,
        ),
    };
    return variants[kind](params, seed);
  }

  /**
   * The kinds: `keyboard`, a full-size desktop keyboard
   * (`AutoMovieArchetypeDesktopKeyboard`), and `laptop`
   * (`AutoMovieArchetypeLaptop`).
   */
  export type Kind = KeyboardHardware.Kind;

  /**
   * The affordance ids across both kinds:
   *
   * - `keys`, `homeRow`: the key field and its home row on the deck's top, both
   *   kinds; see `AutoMovieArchetypeDesktopKeyboard.Affordance`.
   * - `screen`, `lid`: a laptop's display face and the lid's top edge; see
   *   `AutoMovieArchetypeLaptop.Display`. The laptop producer also builds the
   *   display's `hinge`.
   */
  export type Affordance = KeyboardHardware.Affordance;

  /** Outside dimensions in metres and mass in kilograms. */
  export type Dimension = KeyboardHardware.Dimension;

  /** The saved kind, manufacturer model, dimensions and optional identifier. */
  export type IParams = KeyboardHardware.IParams;

  /** The individual figures for one manufacturer model. */
  export type Figures = KeyboardHardware.Figures;

  /** The manufacturer models shared by the saved kinds. */
  export type Model = KeyboardHardware.Model;

  /** The original saved kind order. */
  export const KINDS: readonly KeyboardHardware.Kind[] = ["keyboard", "laptop"];

  /** Distance between adjacent key centres, in metres. */
  export const PITCH: number = 0.01905;

  /** Case edge to key-field margin, in metres. */
  export const MARGIN: number = 0.01;

  /** Inclination of the open lid, in degrees. */
  export const LID: number = 110;

  /** Thickness of the open lid, in metres. */
  export const LID_THICKNESS: typeof KeyboardHardware.LID_THICKNESS =
    KeyboardHardware.LID_THICKNESS;

  /** The units of recorded dimensions. */
  export const UNITS: Readonly<
    Record<KeyboardHardware.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    depth: "m",
    height: "m",
    mass: "kg",
  };

  /** Manufacturer figures by kind and model. */
  export const MODELS: Readonly<{
    [KeyboardHardware.K in KeyboardHardware.Kind]: Readonly<Record<KeyboardHardware.IKindModels[KeyboardHardware.K], KeyboardHardware.Figures>>;
  }> = {
    keyboard: {
      numericKeypad: {
        width: 0.4187,
        depth: 0.1149,
        height: 0.0109,
        mass: 0.39,
      },
      touchId: { width: 0.4187, depth: 0.1149, height: 0.0109, mass: 0.369 },
    },
    laptop: {
      air13: {
        width: 0.3041,
        depth: 0.215,
        height: 0.0113 - KeyboardHardware.LID_THICKNESS,
        mass: 1.24,
      },
      air15: {
        width: 0.3404,
        depth: 0.2376,
        height: 0.0115 - KeyboardHardware.LID_THICKNESS,
        mass: 1.51,
      },
    },
  };

  /** The free dimension bands by kind. */
  export const BANDS: Readonly<
    Record<KeyboardHardware.Kind, Readonly<Partial<Record<KeyboardHardware.Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    keyboard: {},
    laptop: {},
  };

  /** Each saved selector's named producer. */
  export interface IProducers {
    /** The named producer for the saved `keyboard` selector. */
    keyboard: typeof AutoMovieArchetypeDesktopKeyboard.create;

    /** The named producer for the saved `laptop` selector. */
    laptop: typeof AutoMovieArchetypeLaptop.create;
  }

  /** The public producer for each saved kind. */
  export const PRODUCERS: Readonly<IProducers> = {
    keyboard: AutoMovieArchetypeDesktopKeyboard.create,
    laptop: AutoMovieArchetypeLaptop.create,
  };
}
