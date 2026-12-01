import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeKeyboard } from "../AutoMovieArchetypeKeyboard";

/*
 * Shared key field and the manufacturer records used by saved keyboard recipes.
 */
export namespace KeyboardHardware {
  /*
   * The kinds: a full-size keyboard and a laptop.
   */
  export type Kind = "keyboard" | "laptop";

  /*
   * A laptop lid's thickness, metres: an estimate.
   */
  export const LID_THICKNESS: number = 0.006;

  /*
   * The affordance ids:
   *
   * - `keys`: the key field's top, facing up.
   * - `homeRow`: the home row's middle, facing up, ten keys wide.
   * - `screen`: a laptop's screen, facing the typist.
   * - `lid`: a laptop lid's top edge, pinched.
   */
  export type Affordance = "keys" | "homeRow" | "screen" | "lid";

  /*
   * The free dimensions, metres unless stated:
   *
   * - `width`, `depth`, `height`: the base's.
   * - `mass`: kilograms.
   */
  export type Dimension = "width" | "depth" | "height" | "mass";

  /*
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /*
     * Which keyboard.
     */
    kind: K;

    /*
     * The kind's model; drawn from the seed when absent.
     */
    model?: IKindModels[K];

    /*
     * The model's id, unique in a scene; `keyboard` when absent.
     */
    id?: string;
  }

  /*
   * A model's read figures, by dimension.
   */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /*
   * The models read: Apple's Magic Keyboard with Numeric Keypad and its Touch
   * ID (USB-C) version, and the MacBook Air M4 in its 13 and 15 inch sizes.
   */
  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    keyboard: "numericKeypad" | "touchId";
    laptop: "air13" | "air15";
  }

  export type Model = IKindModels[Kind];

  /*
   * The contact ids draw builds or reads.
   */
  export type DrawContact = "keys" | "homeRow";

  /*
   * What draw prepares for its caller.
   */
  export interface IDrawResult<Id extends string> {
    /*
     * The prepared `builder` this call returns.
     */
    builder: AutoMovieArchetypeBuilder<DrawContact | Id, Dimension>;

    /*
     * The prepared `d` this call returns.
     */
    d: Record<Dimension, number>;
  }

  /*
   * Draws the original dimensions in metres and builds the base and key
   * contacts.
   */
  export function draw<Id extends string>(
    kind: Kind,
    params: Omit<IParams, "kind">,
    seed: number | undefined,
  ): IDrawResult<Id> {
    const draw: AutoMovieArchetypeDrawSession<Dimension> =
      new AutoMovieArchetypeDrawSession<Dimension>(
        "keyboard",
        AutoMovieArchetypeKeyboard.UNITS,
        seed,
        params,
      );
    const drawn: Partial<Record<Dimension, number>> = draw.dimensions(
      AutoMovieArchetypeKeyboard.BANDS[kind],
    );
    // Each kind is one of Apple's read models whole.
    const model: IDrawModel = draw.model<Model>(
      "model",
      params.model,
      AutoMovieArchetypeKeyboard.MODELS[kind],
    );
    const read: Partial<Record<Dimension, number>> = {
      ...drawn,
      ...model.figures,
    };
    const d: Record<Dimension, number> = {
      width: read.width!,
      depth: read.depth!,
      height: read.height!,
      mass: read.mass!,
    };
    const builder: AutoMovieArchetypeBuilder<DrawContact | Id, Dimension> =
      new AutoMovieArchetypeBuilder({
        material: "composite",
        acoustic: "plastic",
        id: params.id,
        name: kind,
        draw,
      });
    builder.box(
      "base",
      AutoMovieEngineVector3.create(d.width, d.height, d.depth),
      AutoMovieEngineVector3.create(0, d.height / 2, 0),
      {
        color: kind === "laptop" ? "#8a8d91" : "#2c2f33",
      },
    );
    // The key field: five rows deep from a margin at the front, as wide as
    // the base less a margin each side.
    const rows: number = 5 * AutoMovieArchetypeKeyboard.PITCH;
    const front: number = d.depth / 2 - AutoMovieArchetypeKeyboard.MARGIN;
    builder.affordance({
      id: "keys",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, d.height, front - rows / 2),
      ),
      extent: null,
      width: d.width - 2 * AutoMovieArchetypeKeyboard.MARGIN,
      depth: rows,
    });
    builder.affordance({
      id: "homeRow",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(
          0,
          d.height,
          front - 2.5 * AutoMovieArchetypeKeyboard.PITCH,
        ),
      ),
      extent: null,
      width: 10 * AutoMovieArchetypeKeyboard.PITCH,
      depth: AutoMovieArchetypeKeyboard.PITCH,
    });
    return { builder, d };
  }

  interface IDrawModel {
    name: Model | undefined;
    figures: Figures;
  }
}
