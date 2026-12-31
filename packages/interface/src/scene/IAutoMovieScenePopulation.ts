import type { IAutoMovieCompilerReference } from "../compiler/IAutoMovieCompilerReference";
import type { IAutoMovieGeneratorInputs } from "../compiler/IAutoMovieGeneratorInputs";
import type { IAutoMovieFormationMotion } from "../production/formation/IAutoMovieFormationMotion";
import type { IAutoMovieFormationSlotMotion } from "../production/formation/IAutoMovieFormationSlotMotion";
import type { IAutoMovieFormationStageMarkSet } from "../production/formation/IAutoMovieFormationStageMarkSet";
import type { IAutoMoviePopulationDesign } from "../production/population/IAutoMoviePopulationDesign";

/**
 * A crowd of a scene: its design, the models that its members show and what its
 * members do.
 *
 * Every second of a cue, a mark set or a hero is a second on the clock of the
 * scene's staging, where the contract of a cue speaks of a shot. All shots of the
 * scene therefore see one crowd. Its members are drawn in the rest pose of their
 * models and stop no body.
 *
 * A design with a `place` that names sites, lanes or a region has its members at
 * those anchors in place of its layout. The place is the environment of the scene.
 * Such a member goes with its anchor when a moving part of the environment, or a
 * body that replaces a placement, carries it.
 */
export interface IAutoMovieScenePopulation {
  /**
   * What is repeated and where. Its id is unique among the populations of the
   * scene. The `actor` of a hero is the id of a body of the staging, which stands
   * where the staging puts it.
   */
  readonly design: IAutoMoviePopulationDesign;

  /**
   * The declaration behind each model id of the design, of its levels of detail and
   * of its prototypes. An id without a row, or whose declaration does not exist, is
   * told, and the members that need it are not drawn.
   */
  readonly models: readonly IAutoMovieScenePopulation.IModel[];

  /** Cues that move the crowd as a unit. Absent or empty, it stays in its place. */
  readonly motions?: readonly IAutoMovieScenePopulation.IMotion[];

  /** Cues of single members. Absent or empty, no member differs from its unit. */
  readonly slotMotions?: readonly IAutoMovieScenePopulation.ISlotMotion[];

  /** Marks that members go to, in order of time. Absent or empty, there are none. */
  readonly marks?: readonly IAutoMovieFormationStageMarkSet[];
}

export namespace IAutoMovieScenePopulation {
  /** The declaration that a model id of the design stands for. */
  export interface IModel {
    /** Model id as the design states it. The first row of an id counts. */
    readonly id: string;

    /** The model. Without a `scope` it is searched outward from the scene. */
    readonly source: IAutoMovieCompilerReference<
      | "model"
      | "supplied-model"
      | "part-model"
      | Exclude<keyof IAutoMovieGeneratorInputs, "garment">
    >;
  }

  /** A cue of the whole crowd. It names no motion, since members keep their rest pose. */
  export type IMotion = Omit<IAutoMovieFormationMotion, "formation" | "motion">;

  /** A cue of members named by their slots. */
  export type ISlotMotion = Omit<IAutoMovieFormationSlotMotion, "formation">;
}
