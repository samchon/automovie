import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeStationery } from "../AutoMovieArchetypeStationery";

/**
 * Shared measurement records, geometry preparation and panel contacts for
 * stationery producers.
 */
export namespace StationeryDraw {
  /**
   * The stationery kinds, documented on `AutoMovieArchetypeStationery.Kind`:
   * `book`, `paper` (a loose sheet), `pen`, `clipboard` and `map` (a folded
   * map).
   */
  export type Kind = "book" | "paper" | "pen" | "clipboard" | "map";

  /**
   * The stationery affordance ids: `grip` and `face` on every kind; a book's
   * cover `hinge` and its free `edge`, and its leaf's `page` hinge and
   * `page-edge`; and a folded map's crease `fold`, the moving panel's
   * `fold-edge` and the fixed layer's `support-grip`. The public
   * `AutoMovieArchetypeStationery.Affordance` states each one's place.
   */
  export type Affordance =
    | "grip"
    | "face"
    | "hinge"
    | "edge"
    | "page"
    | "page-edge"
    | "fold"
    | "fold-edge"
    | "support-grip";

  /**
   * Panel width along X, length along Z and thickness along Y in metres. A pen
   * uses length and barrel diameter as `thickness`. Mass is in kilograms.
   */
  export type Dimension = "width" | "length" | "thickness" | "mass";

  /**
   * Saved kind, optional scene ID and compatible fixed dimensions or clipboard
   * model.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Selects the named construction and its measurement table. */
    kind: K;

    /**
     * Catalogue model for clipboard recipes. Other kinds have an empty model
     * table.
     */
    model?: IKindModels[K];

    /** Scene object ID, defaulting to `stationery`. */
    id?: string;
  }

  /** One clipboard model's correlated numbers in the declared dimension units. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    book: never;
    paper: never;
    pen: never;
    clipboard: "56055" | "604037";
    map: never;
  }

  /** Esselte A4 model labels `56055` and `604037`. */
  export type Model = IKindModels[Kind];

  /**
   * The applicable admitted dimensions and a builder carrying the same draw
   * provenance.
   */
  export interface IPrepareResult<Id extends Affordance> {
    /** Model builder initialized with the owner's recorded dimensions. */
    builder: AutoMovieArchetypeBuilder<Id, Dimension>;

    /** Admitted dimensions supplied by that kind's bands and selected model. */
    d: Partial<Record<Dimension, number>>;
  }

  /**
   * Read the model's applicable band values and catalogue figures.
   *
   * @param kind Saved selector whose measurement record applies.
   * @param params Optional ID and fixed dimensions or clipboard model.
   * @param seed Numeric seed or undefined for the original defaults.
   * @returns The selected dimensions and a builder using their provenance.
   * @throws {AutoMovieArchetypeRefusal} If a setting or model is inadmissible.
   */
  export function prepare<Id extends Affordance>(
    kind: Kind,
    params: Omit<IParams, "kind">,
    seed?: number,
  ): IPrepareResult<Id> {
    const draw: AutoMovieArchetypeDrawSession<Dimension> =
      new AutoMovieArchetypeDrawSession<Dimension>(
        "stationery",
        AutoMovieArchetypeStationery.UNITS,
        seed,
        params,
      );
    const drawn: Partial<Record<Dimension, number>> = draw.dimensions(
      AutoMovieArchetypeStationery.BANDS[kind],
      AutoMovieArchetypeStationery.BANDS,
    );
    // A clipboard is one of Esselte's two models whole.
    const model: IPrepareModel = draw.model<Model>(
      "model",
      params.model,
      AutoMovieArchetypeStationery.MODELS[kind],
    );
    const d: Partial<Record<Dimension, number>> = {
      ...drawn,
      ...model.figures,
    };
    const builder: AutoMovieArchetypeBuilder<Id, Dimension> =
      new AutoMovieArchetypeBuilder({
        material: kind === "paper" || kind === "map" ? "paper" : "composite",
        acoustic: kind === "paper" || kind === "map" ? "soft" : "plastic",
        id: params.id,
        name: NAMES[kind],
        draw,
      });
    return { builder, d };
  }

  /** Panel dimensions in metres for a body lying in the model's XZ plane. */
  export interface IPanel {
    /** Extent across the panel along X in metres. */
    width: number;

    /** Extent from the head toward the near edge along Z in metres. */
    length: number;

    /** Height of the panel's upper face above its bottom plane, in metres. */
    thick: number;
  }

  /**
   * Place the near pinch and upper working face of a horizontal panel.
   *
   * @param builder The prop under construction.
   * @param dimensions Model panel dimensions in metres.
   * @param gripInset Distance in metres from the near `+Z` boundary toward
   *   centre.
   * @param rides Optional `fold` mechanism carrying the face frame.
   */
  export function addPanelContacts(
    builder: AutoMovieArchetypeBuilder<Affordance, Dimension>,
    dimensions: IPanel,
    gripInset: number,
    rides?: "fold",
  ): void {
    const { width, length, thick }: typeof dimensions = dimensions;
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, thick / 2, length / 2 - gripInset),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "precision",
      aperture: thick,
      length: width,
    });
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, thick, 0),
      ),
      extent: null,
      width,
      depth: length,
      ...(rides === undefined ? {} : { rides }),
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
const NAMES: Readonly<Record<StationeryDraw.Kind, string>> = {
  book: "book",
  paper: "sheet of paper",
  pen: "pen",
  clipboard: "clipboard",
  map: "folded map",
};
