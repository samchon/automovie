import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeSmoking } from "../AutoMovieArchetypeSmoking";

/*
 * The seeded recipes originally published as `createSmoking`.
 */
export namespace SmokingPropDraw {
  /*
   * The kinds.
   */
  export type Kind = "cigarette" | "lighter";

  /*
   * The affordance ids:
   *
   * - `grip`: a cigarette's pinch just beyond its filter, or the hand round a
   *   lighter's body.
   * - `mouth`: a cigarette's filter end, which the lips take.
   * - `flame`: where fire is: a cigarette's lit end, or the point above a
   *   lighter's top where its flame stands.
   * - `wheel`: a lighter's spark wheel, a knob the thumb rolls a quarter turn
   *   (the turn is an estimate).
   * - `valve`: a lighter's gas lever, a button under the thumb pressed 3 mm (an
   *   estimate).
   */
  export type Affordance = "grip" | "mouth" | "flame" | "wheel" | "valve";

  /*
   * The free dimensions, metres unless stated:
   *
   * - `length`: a cigarette's length, or a lighter's height.
   * - `diameter`: a cigarette's diameter, or a lighter's thickness along `+Z`.
   * - `width`: a lighter's width along `+X`.
   * - `filter`: the length of a cigarette's filter.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "diameter" | "width" | "filter" | "mass";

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
     * Which thing.
     */
    kind: K;

    /*
     * A lighter's model; drawn from the seed when absent.
     */
    model?: IKindModels[K];

    /*
     * The model's id, unique in a scene; `smoking` when absent.
     */
    id?: string;
  }

  /*
   * A model's read figures, by dimension.
   */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /*
   * The lighters read: BIC's Maxi J26 and Mini J25.
   */
  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    cigarette: never;
    lighter: "J26" | "J25";
  }

  export type Model = IKindModels[Kind];

  /*
   * What prepare prepares for its caller.
   */
  export interface IPrepareResult<Id extends Affordance> {
    /*
     * The prepared `builder` this call returns.
     */
    builder: AutoMovieArchetypeBuilder<Id, Dimension>;

    /*
     * The prepared `d` this call returns.
     */
    d: Partial<Record<Dimension, number>>;
  }

  /*
   * Prepare an empty builder and the previously recorded smoking dimensions.
   * Parameter params: Fixed dimensions in metres or kilograms, an optional scene
   * ID, and a model where the saved recipe has one.
   * Parameter seed: The seed that draws the saved dimensions and model, or
   * undefined for the original defaults.
   * Parameter kind: The saved kind whose recipe is used.
   * Returns: The builder and dimensions the named producer reads.
   * When the model or a fixed parameter
   * lies outside its admitted recipe.
   */
  export function prepare<Id extends Affordance>(
    kind: Kind,
    params: Omit<IParams, "kind">,
    seed?: number,
  ): IPrepareResult<Id> {
    const draw: AutoMovieArchetypeDrawSession<Dimension> =
      new AutoMovieArchetypeDrawSession<Dimension>(
        "smoking",
        AutoMovieArchetypeSmoking.UNITS,
        seed,
        params,
      );
    const drawn: Partial<Record<Dimension, number>> = draw.dimensions(
      AutoMovieArchetypeSmoking.BANDS[kind],
      AutoMovieArchetypeSmoking.BANDS,
    );
    // A lighter is one of BIC's two models whole.
    const model: IPrepareModel = draw.model<Model>(
      "model",
      params.model,
      AutoMovieArchetypeSmoking.MODELS[kind],
    );
    const d: Partial<Record<Dimension, number>> = {
      ...drawn,
      ...model.figures,
    };
    const builder: AutoMovieArchetypeBuilder<Id, Dimension> =
      new AutoMovieArchetypeBuilder({
        material: "composite",
        acoustic: "soft",
        id: params.id,
        name: model.name === undefined ? kind : ` ${model.name}`,
        draw,
      });
    return { builder, d };
  }

  interface IPrepareModel {
    name: Model | undefined;
    figures: Figures;
  }
}
