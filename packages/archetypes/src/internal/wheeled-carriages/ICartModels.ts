import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { ICartFigures } from "./ICartFigures";

/** The read carriers' figures, castors, shafts and ranges, the type of `AutoMovieArchetypeCart.MODELS`. */
export interface ICartModels {
  figures: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeCart.Kind,
        Readonly<Partial<Record<AutoMovieArchetypeCart.Model, ICartFigures>>>
      >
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
            Record<AutoMovieArchetypeCart.Dimension, IAutoMovieArchetypeBand>
          >
        >
      >
    >
  >;
}
