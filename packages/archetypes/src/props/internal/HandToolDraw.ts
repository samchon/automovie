import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { TOOL_BANDS } from "../constants/TOOL_BANDS";
import { AutoMovieArchetypeTool } from "../AutoMovieArchetypeTool";

/** Admits shared hand-tool measurements and prepares their straight grips. */
export namespace HandToolDraw {
  /**
   * The hand tools' kinds, documented on `AutoMovieArchetypeTool.Kind`: the
   * tools `hammer`, `saw` and `screwdriver`, the cutlery `spoon`, `fork`,
   * `ladle` and `knife`, and the stage `primingWire`.
   */
  export type Kind =
    | "hammer"
    | "saw"
    | "screwdriver"
    | "spoon"
    | "fork"
    | "ladle"
    | "knife"
    | "primingWire";

  /**
   * Metric width and axial length of the single plate representing the fork
   * tines.
   */
  export interface ITines {
    /** Span of the tines plate across model X, in metres. */
    width: number;

    /** Extent of the tines plate along model Y, in metres. */
    length: number;
  }

  /**
   * A hand tool's affordance ids: `grip`, where the hand holds it, and `face`,
   * the working face or tip (a hammer's head, a saw's teeth, a knife's edge, a
   * bowl, or a shank's or tines' tip). Each kind's builder places them.
   */
  export type Affordance = "grip" | "face";

  /**
   * Overall length, handle diameter, blade or shank length, knife blade width
   * and ladle bowl diameter in metres. Mass is in kilograms.
   */
  export type Dimension =
    | "length"
    | "gripDiameter"
    | "blade"
    | "bladeWidth"
    | "bowl"
    | "mass";

  /**
   * Saved selector, optional scene ID, applicable finite measurements and
   * table-knife model.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Selects the tool's measurement table, model admission and body. */
    kind: K;

    /** Catalogue choice for a table knife. Omit it to draw the model. */
    model?: IKindModels[K];

    /** Scene object ID, defaulting to `tool`. */
    id?: string;
  }

  /**
   * Correlated overall length, blade length and width, and mass of one table
   * knife.
   */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    hammer: never;
    saw: never;
    screwdriver: never;
    spoon: never;
    fork: never;
    ladle: never;
    knife: "eichenlaub" | "robertWelch";
    primingWire: never;
  }

  /** Catalogue IDs `eichenlaub` for Altdeutsch and `robertWelch` for Malvern. */
  export type Model = IKindModels[Kind];

  /**
   * Finite applicable hand-tool measurements by kind. Knife shape and mass come
   * from a model row.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = TOOL_BANDS;

  /** Admitted measurements and ready builder carrying the same draw provenance. */
  export interface IPrepareResult<Id extends Affordance> {
    /** Empty tool builder with scene identity, material and the adopted draw. */
    builder: AutoMovieArchetypeBuilder<Id, Dimension>;

    /** Dimensions supplied by applicable bands and the selected catalogue row. */
    d: Partial<Record<Dimension, number>>;
  }

  /**
   * Admit the selected tool's settings and prepare its geometry.
   *
   * @param kind Saved selector for the applicable bands and model tables.
   * @param params Optional ID, compatible fixed values and table-knife model.
   * @param seed Numeric seed for omitted measurements and model choice.
   * @returns The admitted dimensions and a builder from the same draw.
   * @throws {AutoMovieArchetypeRefusal} If a model or fixed setting is
   *   inadmissible.
   */
  export function prepare<Id extends Affordance>(
    kind: Kind,
    params: Omit<IParams, "kind">,
    seed?: number,
  ): IPrepareResult<Id> {
    const draw: AutoMovieArchetypeDrawSession<Dimension> =
      new AutoMovieArchetypeDrawSession<Dimension>(
        "tool",
        AutoMovieArchetypeTool.UNITS,
        seed,
        params,
      );
    const drawn: Partial<Record<Dimension, number>> = draw.dimensions(
      BANDS[kind],
      BANDS,
    );
    // A table knife is one of the two read knives whole.
    const model: IPrepareModel = draw.model<Model>(
      "model",
      params.model,
      AutoMovieArchetypeTool.MODELS[kind],
    );
    const d: Partial<Record<Dimension, number>> = {
      ...drawn,
      ...model.figures,
    };
    const builder: AutoMovieArchetypeBuilder<Id, Dimension> =
      new AutoMovieArchetypeBuilder({
        material: "composite",
        acoustic: "metal",
        id: params.id,
        name: kind,
        draw,
      });
    return { builder, d };
  }

  /** The common grip and work IDs on the straight-handle builder's input model. */
  export type HandleContact = "grip" | "face";

  /**
   * Build a straight Y-axis handle and register its local grasp.
   *
   * The grasp faces `-Z`, spans up to 0.12 metres and uses the full diameter
   * for its aperture. The built cylinder starts at the origin.
   *
   * @param builder The tool model under construction.
   * @param length Handle length in metres.
   * @param radius Handle radius in metres.
   * @param options Optional steel finish, precision grip, round symmetry and
   *   butt-end placement. The other placement is near the working end.
   */
  export function handle(
    builder: AutoMovieArchetypeBuilder<HandleContact, Dimension>,
    length: number,
    radius: number,
    options: IHandleOptions = {},
  ): void {
    builder.rod(
      "handle",
      radius,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, length, 0),
      options.steel === true
        ? { color: "#b9bcc0", surface: "steel" }
        : { color: "#8a5a35" },
    );
    const held: number = Math.min(length, AutoMovieArchetypeTool.GRIP);
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: options.round === true ? "round" : "half",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          options.atButt === true ? held / 2 : length - held / 2,
          0,
        ),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: options.precision === true ? "precision" : "power",
      aperture: 2 * radius,
      length: held,
    });
  }

  interface IPrepareModel {
    name: Model | undefined;
    figures: Figures;
  }

  /** The `options` argument of `handle`. */
  export interface IHandleOptions {
    steel?: boolean;
    precision?: boolean;
    round?: boolean;
    atButt?: boolean;
  }
}
