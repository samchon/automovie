import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";

/** Constructs a display counter with catalogue size and mass. */
export namespace AutoMovieArchetypeShowcase {
  /**
   * Build a closed display-case model from a Full Vision catalogue entry.
   *
   * The case spans X, with the customer on `+Z` and the clerk on `-Z`. Both
   * entries stand 38 inches high and 20 inches deep. The chosen entry supplies
   * the body length and mass together.
   *
   * @param params Optional catalogue model and scene object ID.
   * @param seed Numeric seed for an omitted model. Without either choice the 48
   *   inch `PW/SC482` model is selected.
   * @returns The case's solid geometry, upper `top` surface and customer side
   *   `edge` on that surface's boundary.
   * @throws {AutoMovieArchetypeRefusal} If the catalogue model is unavailable.
   */
  export function create(
    params: AutoMovieArchetypeShowcase.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeShowcase.Affordance,
    AutoMovieArchetypeShowcase.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeShowcase.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeShowcase.Dimension>(
        "showcase",
        AutoMovieArchetypeShowcase.UNITS,
        seed,
      );
    const model: ICreateShowcaseModel =
      draw.model<AutoMovieArchetypeShowcase.Model>(
        "model",
        params.model,
        AutoMovieArchetypeShowcase.MODELS,
      );
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeShowcase.Affordance,
      AutoMovieArchetypeShowcase.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "glass",
      id: params.id,
      name: `glass showcase ${model.name}`,
      draw,
    });
    const length: number = model.figures.length!;
    builder.box(
      "case",
      AutoMovieEngineVector3.create(length, CASE.height, CASE.depth),
      AutoMovieEngineVector3.create(0, CASE.height / 2, 0),
      {
        color: "#d9e4e8",
      },
    );
    builder.affordance({
      id: "top",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, CASE.height, 0),
      ),
      extent: null,
      width: length,
      depth: CASE.depth,
    });
    builder.affordance({
      id: "edge",
      kind: "ledge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, CASE.height, CASE.depth / 2),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      length,
    });
    return builder.build(model.figures.mass!);
  }

  /**
   * Econoco Full Vision display cases by catalogue id:
   *
   * - `PW/SC482`: the 48 in case.
   * - `PW/SC702`: the 70 in case.
   */
  export type Model = "PW/SC482" | "PW/SC702";

  /** Catalogue-owned length along X in metres and empty case mass in kilograms. */
  export type Dimension = "length" | "mass";

  /** Uses metres for catalogue length and kilograms for catalogue mass. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeShowcase.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    length: "m",
    mass: "kg",
  };

  /**
   * Recorded Econoco Full Vision length and mass pairs in SI units. The 48 inch
   * model weighs 170 pounds and the 70 inch model weighs 190 pounds. The 48
   * inch entry is the seedless default.
   *
   * @see https://www.econoco.com/media/contentmanager/content/brochure/Showcases_and_Counters_-_2025_1.pdf
   */
  export const MODELS: Readonly<
    Record<
      AutoMovieArchetypeShowcase.Model,
      Readonly<Partial<Record<AutoMovieArchetypeShowcase.Dimension, number>>>
    >
  > = {
    "PW/SC482": {
      length: 48 * AutoMovieArchetypeUnits.INCH,
      mass: 170 * AutoMovieArchetypeUnits.POUND,
    },
    "PW/SC702": {
      length: 70 * AutoMovieArchetypeUnits.INCH,
      mass: 190 * AutoMovieArchetypeUnits.POUND,
    },
  };

  /** The upward `top` surface and its customer-side `edge` along model X. */
  export type Affordance = "top" | "edge";

  /**
   * Clerk-side door dimensions in metres when recorded. The current catalogue
   * stores `null` and generates a closed case.
   */
  export const DOORS: Readonly<IDoors> | null = null;

  /** Optional catalogue model and scene object ID for a display case. */
  export interface IParams {
    /**
     * Selects either recorded size and mass pair. Defaults to the 48 inch model
     * without a seed.
     */
    model?: Model;

    /** Scene object ID, defaulting to `showcase`. */
    id?: string;
  }

  /** A recorded clerk-side door's size, the shape of `DOORS`. */
  export interface IDoors {
    /** Clerk-side door width, metres. */
    width: number;

    /** Clerk-side door height, metres. */
    height: number;
  }
}

/*
 * A Full Vision showcase's depth and height, metres, the same for both models:
 * the sheet's "20" deep x 38" high".
 */
const CASE: Readonly<ICase> = {
  depth: 20 * AutoMovieArchetypeUnits.INCH,
  height: 38 * AutoMovieArchetypeUnits.INCH,
};

interface ICreateShowcaseModel {
  name: AutoMovieArchetypeShowcase.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeShowcase.Dimension, number>>
  >;
}

interface ICase {
  depth: number;
  height: number;
}
