import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { CARE_ITEM_BANDS } from "../constants/CARE_ITEM_BANDS";
import { AutoMovieArchetypeCareItem } from "../AutoMovieArchetypeCareItem";

/** Admits personal-care measurements and builds the shared handle and head. */
export namespace GroomingPropDraw {
  /**
   * The care items' kinds, documented on `AutoMovieArchetypeCareItem.Kind`:
   * `tissue`, `comb`, `toothbrush`, `tube`, `razor` and `lipstick`.
   */
  export type Kind =
    | "tissue"
    | "comb"
    | "toothbrush"
    | "tube"
    | "razor"
    | "lipstick";

  /** Metric footprint of the authored razor cartridge. */
  export interface ICartridge {
    /** Cartridge span across model X, in metres. */
    width: number;

    /** Cartridge extent along model Z, in metres. */
    depth: number;
  }

  /**
   * The care items' affordance ids: `grip`, where the hand holds the item;
   * `face`, its working face (a tissue's or toothbrush's top, a comb's teeth, a
   * razor's cartridge, a lipstick's or tube's tip); and `cap`, a tube's turning
   * cap, which only the tube builds.
   */
  export type Affordance = "grip" | "face" | "cap";

  /**
   * Length follows Z. Width measures a span or diameter depending on the kind.
   * Geometry uses metres and mass uses kilograms.
   */
  export type Dimension = "length" | "width" | "thickness" | "mass";

  /**
   * Saved kind and optional scene ID, finite band settings and applicable
   * model.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Selects the prop builder and its admitted measurement records. */
    kind: K;

    /**
     * Selects a tube diameter or whole razor model when that kind owns a
     * catalogue.
     */
    model?: IKindModels[K];

    /** Scene object ID, defaulting to `careItem`. */
    id?: string;
  }

  /** Tube width or correlated razor length and mass from one selected model. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    tissue: never;
    comb: never;
    toothbrush: never;
    tube:
      | "alltub13_5"
      | "alltub19"
      | "alltub22"
      | "alltub25"
      | "alltub28"
      | "alltub30"
      | "alltub35"
      | "alltub38"
      | "alltub40"
      | "alltub50";
    razor: "edwinJagger" | "gilletteMach3";
    lipstick: never;
  }

  /**
   * Recorded Alltub diameter identifiers and the Edwin Jagger and Gillette
   * Mach3 model identifiers.
   */
  export type Model = IKindModels[Kind];

  /**
   * Applicable free measurements by kind. A selected tube model supplies the
   * length band.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = CARE_ITEM_BANDS;

  /** Builder and admitted dimensions derived from the same draw. */
  export interface IPrepareResult<Id extends Affordance> {
    /** Empty geometry builder with the saved ID, material and draw provenance. */
    builder: AutoMovieArchetypeBuilder<Id, Dimension>;

    /**
     * Applicable values from the model and dimensions admitted for the selected
     * kind.
     */
    d: Partial<Record<Dimension, number>>;
  }

  /**
   * Admit one personal-care record and return its ready geometry builder.
   *
   * The tube model sets width and selects a compatible length band. A razor
   * model specifies its length and mass together.
   *
   * @param kind Selector whose measurement tables apply.
   * @param params Optional ID, applicable finite measurements and model.
   * @param seed Numeric seed for omitted values and model choice.
   * @returns A builder carrying the same provenance as the returned
   *   measurements.
   * @throws {AutoMovieArchetypeRefusal} If a model or fixed value is
   *   inadmissible.
   */
  export function prepare<Id extends Affordance>(
    kind: Kind,
    params: Omit<IParams, "kind">,
    seed?: number,
  ): IPrepareResult<Id> {
    const draw: AutoMovieArchetypeDrawSession<Dimension> =
      new AutoMovieArchetypeDrawSession<Dimension>(
        "careItem",
        AutoMovieArchetypeCareItem.UNITS,
        seed,
        params,
      );
    // A tube is one of Alltub's diameters, its length drawn in that diameter's own range; a razor one of the two razors read, whole.
    const model: IPrepareModel = draw.model<Model>(
      "model",
      params.model,
      AutoMovieArchetypeCareItem.MODELS[kind],
    );
    // The model's own range bands its length, so the author's length is checked in it.
    const range: IAutoMovieArchetypeBand | undefined =
      model.name === undefined
        ? undefined
        : AutoMovieArchetypeCareItem.TUBE_LENGTHS[model.name];
    const d: Partial<Record<Dimension, number>> = {
      ...draw.dimensions(
        range === undefined ? BANDS[kind] : { ...BANDS[kind], length: range },
        BANDS,
      ),
      ...model.figures,
    };
    const builder: AutoMovieArchetypeBuilder<Id, Dimension> =
      new AutoMovieArchetypeBuilder({
        material: "composite",
        acoustic: kind === "tissue" ? "soft" : "plastic",
        id: params.id,
        name: NAMES[kind],
        draw,
      });
    return { builder, d };
  }

  /** The two contacts supplied by the shared toothbrush and razor head builder. */
  export type AddHeadContact = "grip" | "face";

  /** Metric geometry for the cylindrical handle and flat working head. */
  export interface IHead {
    /** Entire tool length along Z, in metres. */
    length: number;

    /** Cylindrical handle diameter and grip aperture, in metres. */
    width: number;

    /** Extent of the working head along Z, in metres. */
    head: number;

    /** Working-head span across X, in metres. */
    across: number;
  }

  /** Separate finish colours for the handle cylinder and rectangular head. */
  export interface IHeadColors {
    /** Cylinder colour for the gripped handle. */
    handle: string;

    /** Block colour for the working head. */
    head: string;
  }

  /**
   * Construct a cylindrical handle and flat rectangular working head.
   *
   * The butt lies at Z zero and the head ends at the overall Z length. The
   * handle grip and working face both point toward `+Y`.
   *
   * @param builder The prepared prop with its adopted measurement record.
   * @param dimensions Overall length, handle diameter and head size in metres.
   * @param colors Independent colours for the handle and working head.
   */
  export function addHead(
    builder: AutoMovieArchetypeBuilder<AddHeadContact, Dimension>,
    dimensions: IHead,
    colors: IHeadColors,
  ): void {
    const { length, width, head, across }: typeof dimensions = dimensions;
    builder.rod(
      "handle",
      width / 2,
      AutoMovieEngineVector3.create(0, width / 2, 0),
      AutoMovieEngineVector3.create(0, width / 2, length - head),
      { color: colors.handle },
    );
    builder.box(
      "head",
      AutoMovieEngineVector3.create(across, width * 1.6, head),
      AutoMovieEngineVector3.create(0, width * 0.8, length - head / 2),
      { color: colors.head },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, width / 2, (length - head) / 2),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      aperture: width,
      length: length - head,
    });
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, width * 1.6, length - head / 2),
      ),
      extent: null,
      width: across,
      depth: head,
    });
  }

  interface IPrepareModel {
    name: Model | undefined;
    figures: Figures;
  }
}

/*
 * The readable name of each kind.
 */
const NAMES: Readonly<Record<GroomingPropDraw.Kind, string>> = {
  tissue: "tissue",
  comb: "comb",
  toothbrush: "toothbrush",
  tube: "cream tube",
  razor: "razor",
  lipstick: "lipstick",
};
