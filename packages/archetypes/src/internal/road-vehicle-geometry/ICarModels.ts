import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";

/**
 * The read car models by class: each model's figures whole, the ranges a
 * single model's source states inside it, and the tyres a model is offered on.
 */
export interface ICarModels {
  /** Each class's models, every figure a model's source gives. */
  figures: Readonly<
    Record<
      AutoMovieArchetypeCar.Kind,
      Readonly<
        Partial<
          Record<
            AutoMovieArchetypeCar.Model,
            Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>
          >
        >
      >
    >
  >;

  /** The bands a single model's source states, drawn inside that model. */
  ranges: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeCar.Model,
        Readonly<
          Partial<
            Record<AutoMovieArchetypeCar.Dimension, IAutoMovieArchetypeBand>
          >
        >
      >
    >
  >;

  /** The tyres each model is offered on, with each tyre's figures. */
  tyres: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeCar.Model,
        Readonly<
          Partial<
            Record<
              AutoMovieArchetypeCar.Tyre,
              Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>
            >
          >
        >
      >
    >
  >;
}
