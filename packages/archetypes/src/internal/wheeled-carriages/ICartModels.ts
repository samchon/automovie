import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { ICartFigures } from "./ICartFigures";

/** The read carriers' figures, castors, shafts and ranges, the type of `AutoMovieArchetypeCart.MODELS`. */
export interface ICartModels {
  /**
   * The read models of each kind that has any; the kinds whose bands span their
   * figures always have them.
   */
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeCart.Kind, ICartFigureRows>> &
      Record<
        "cart" | "rickshaw" | "chariot" | "carriage",
        ICartFigureRows
      >
  >;
  castors: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeCart.Kind,
        Readonly<Partial<Record<AutoMovieArchetypeCart.Castor, ICartFigures>>>
      >
    >
  >;
  shafts: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeCart.Model,
        Readonly<Partial<Record<AutoMovieArchetypeCart.Shaft, ICartFigures>>>
      >
    >
  >;
  ranges: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeCart.Model,
        Readonly<
          Partial<
            Record<AutoMovieArchetypeCart.Dimension, IAutoMovieModelBand>
          >
        >
      >
    >
  >;
}

/** One kind's read models by name. */
type ICartFigureRows = Readonly<
  Partial<Record<AutoMovieArchetypeCart.Model, ICartFigures>>
>;
