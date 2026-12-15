import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";
import type { AutoMovieArchetypeCanoe } from "../../vehicles/water/AutoMovieArchetypeCanoe";
import type { AutoMovieArchetypeRowboat } from "../../vehicles/water/AutoMovieArchetypeRowboat";
import type { BoatModelFigures } from "./BoatModelFigures";
import type { IBoatModelsOar } from "./IBoatModelsOar";

/**
 * The read boats by kind, the options a canoe is built in, and the oars a
 * rowboat is rowed with.
 */
export interface IBoatModels {
  /**
   * Each kind's read hulls, each whole, keyed by the models that kind makes; a
   * launch is drawn from its bands alone.
   */
  hulls: Readonly<{
    rowboat: Readonly<Record<AutoMovieArchetypeRowboat.Model, BoatModelFigures>>;
    canoe: Readonly<Record<AutoMovieArchetypeCanoe.Model, BoatModelFigures>>;
    launch: Readonly<Partial<Record<AutoMovieArchetypeBoat.Model, BoatModelFigures>>>;
  }>;

  /** Each read canoe's layups. */
  layups: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeBoat.Model,
        Readonly<Partial<Record<AutoMovieArchetypeBoat.Layup, BoatModelFigures>>>
      >
    >
  >;

  /** The read oars by length. */
  oars: readonly Readonly<IBoatModelsOar>[];
}
