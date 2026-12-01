import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/**
 * Constructs a handheld electric flashlight with lens and momentary switch
 * contacts.
 */
export namespace AutoMovieArchetypeTorch {
  /**
   * Build a Maglite-style flashlight standing on its tail along `+Y`.
   *
   * The barrel grip faces `-Z`, the lens follows the upward beam axis, and the
   * switch on the `+Z` side presses in by 0.002 metres.
   *
   * @param params Optional scene ID and complete Maglite model. The ID defaults
   *   to `torch`. The model supplies all measured dimensions.
   * @param seed Numeric seed for the model when omitted. Omit it for
   *   `twoCellD`, 0.254 metres long and 0.674 kilograms.
   * @returns The flashlight with `grip`, `lens` and `switch` contacts.
   * @throws {AutoMovieArchetypeRefusal} If its model is unavailable or a
   *   catalogue figure is fixed.
   */
  export function create(
    params: AutoMovieArchetypeTorch.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeTorch.Affordance,
    AutoMovieArchetypeTorch.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTorch.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeTorch.Dimension>(
        "torch",
        AutoMovieArchetypeTorch.UNITS,
        seed,
        params,
      );
    // A torch is one of the maker's models whole.
    const model: ICreateTorchModel = draw.model<AutoMovieArchetypeTorch.Model>(
      "model",
      params.model,
      AutoMovieArchetypeTorch.MODELS,
    );
    const d: Record<AutoMovieArchetypeTorch.Dimension, number> = {
      length: model.figures.length!,
      diameter: model.figures.diameter!,
      mass: model.figures.mass!,
    };
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeTorch.Affordance,
      AutoMovieArchetypeTorch.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "aluminium",
      id: params.id,
      name: "torch",
      draw,
    });
    const barrel: number = d.length - AutoMovieArchetypeTorch.HEAD;
    const r: number = d.diameter / 2;
    builder.rod(
      "barrel",
      r,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, barrel, 0),
      { color: "#2c2f33" },
    );
    builder.rod(
      "head",
      AutoMovieArchetypeTorch.HEAD_DIAMETER / 2,
      AutoMovieEngineVector3.create(0, barrel, 0),
      AutoMovieEngineVector3.create(0, d.length, 0),
      {
        color: "#3a3d42",
      },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, barrel / 2, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: d.diameter,
      length: barrel,
    });
    builder.affordance({
      id: "lens",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, d.length, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "switch",
      kind: "button",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, barrel - 0.02, r),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      travel: AutoMovieArchetypeTorch.PRESS,
    });
    return builder.build(d.mass);
  }

  /** Shared head diameter for both models, 0.057 metres. */
  export const HEAD_DIAMETER: number = 0.057;

  /** Estimated axial length of the wider head, 0.04 metres. */
  export const HEAD: number = 0.04;

  /** Authored switch travel toward the barrel, 0.002 metres. */
  export const PRESS: number = 0.002;

  /** Barrel `grip`, axial `lens` and inward-moving side `switch`. */
  export type Affordance = "grip" | "lens" | "switch";

  /**
   * Tail-to-lens length and barrel diameter in metres. Battery-inclusive mass
   * is in kilograms.
   */
  export type Dimension = "length" | "diameter" | "mass";

  /** Units used by both recorded flashlight models. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeTorch.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    length: "m",
    diameter: "m",
    mass: "kg",
  };

  /**
   * Scene ID and model selection. The selected catalogue row supplies length,
   * diameter and mass together. Explicit overrides of those measurements are
   * inadmissible.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Selects a Maglite D-cell model. Omit it and the seed for `twoCellD`. */
    model?: Model;

    /** Scene object ID, defaulting to `torch`. */
    id?: string;
  }

  /** Correlated length, barrel diameter and battery-inclusive mass of one model. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /** Maglite 2-cell and 3-cell D LED models, `twoCellD` and `threeCellD`. */
  export type Model = "twoCellD" | "threeCellD";

  /**
   * Whole flashlight dimensions and masses with batteries. The models share the
   * same barrel diameter. The 2-cell model is the seedless default.
   *
   * @see https://maglite.com/pages/specifications-maglite-2-cell-d-led-flashlight
   * @see https://maglite.com/pages/specifications-maglite-3-cell-d-led-flashlight
   */
  export const MODELS: Readonly<
    Record<AutoMovieArchetypeTorch.Model, AutoMovieArchetypeTorch.Figures>
  > = {
    twoCellD: { length: 0.254, diameter: 0.03967, mass: 0.674 },
    threeCellD: { length: 0.313, diameter: 0.03967, mass: 0.856 },
  };
}

interface ICreateTorchModel {
  name: AutoMovieArchetypeTorch.Model | undefined;
  figures: AutoMovieArchetypeTorch.Figures;
}
