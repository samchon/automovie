import type { IAutoMovieModelDeclaration } from "../../model";
import type { IAutoMoviePlantingFooting } from "../../soft/IAutoMoviePlantingFooting";
import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";

/**
 * One kind of plant in a planting. All its plants share one model, and each
 * stands apart from its neighbours by its own turn, size, tint and lean.
 *
 * A young plant or another form of the same plant is a species of its own with
 * its own model, so its weight gives its share.
 */
export interface IAutoMovieEnvironmentSpecies {
  /** Id, unique in its planting. */
  id: string;

  /** The plant, its stem's foot at the origin. */
  model: IAutoMovieEnvironmentModelSource;

  /**
   * Its share of the plants beside the other species' weights; 1 when absent.
   *
   * @exclusiveMinimum 0
   */
  weight?: number;

  /**
   * Diameter of the model's stem at the ground, metres. Each plant's stem widens
   * with `scale` and its own width, and keeps off what the planting avoids by its
   * half.
   *
   * @minimum 0
   */
  trunk: number | Pick<IAutoMovieModelDeclaration.IQuantity, "dimension">;

  /**
   * The slope and the water it can stand in; any slope, and no water, when absent. In
   * water it stands on the bed.
   */
  footing?: IAutoMoviePlantingFooting;

  /**
   * Size over the model's; 1 when absent. It multiplies `height` and `width`.
   *
   * @exclusiveMinimum 0
   */
  scale?: number;

  /**
   * Turns each plant about the vertical by its own angle from the whole circle,
   * so that neighbours show different sides; `false` stands each as its model
   * stands. True when absent.
   */
  turn?: boolean;

  /**
   * Each plant's height over the model's, drawn evenly between the two; 1 when
   * absent.
   */
  height?: IAutoMovieEnvironmentSpecies.IRange;

  /**
   * Each plant's size across both level axes over the model's, drawn evenly
   * between the two and apart from its height; 1 when absent. Its stem widens
   * with it.
   */
  width?: IAutoMovieEnvironmentSpecies.IRange;

  /**
   * The model's own height as its maker measures it, metres, which `heights`
   * is read against. The model's bounds do not stand for it: a crown's leaves
   * may reach past the top its maker states.
   *
   * @exclusiveMinimum 0
   */
  stature?: number | Pick<IAutoMovieModelDeclaration.IQuantity, "dimension">;

  /**
   * Each plant's height in metres, drawn evenly between the two after the
   * planting's `variation` narrows them toward `stature`; in place of
   * `height`, and only with `stature`.
   */
  heights?: IAutoMovieEnvironmentSpecies.IRange;

  /**
   * Each plant's trunk diameter in metres, drawn as `heights` is but read
   * against `trunk`; its whole width follows its trunk. In place of `width`.
   */
  trunks?: IAutoMovieEnvironmentSpecies.IRange;

  /**
   * Colours that multiply the model's, `#RRGGBB`, one drawn for each plant; the
   * model's own when absent. Near white keeps the model's colours near its own.
   *
   * @minItems 1
   */
  tints?: readonly string[];
}

export namespace IAutoMovieEnvironmentSpecies {
  /** Two bounds drawn evenly between, a share or metres as its field says. */
  export interface IRange {
    /**
     * The least.
     *
     * @exclusiveMinimum 0
     */
    least: number;

    /**
     * The most, no less than `least`.
     *
     * @exclusiveMinimum 0
     */
    most: number;
  }
}
