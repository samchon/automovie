import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieMotionHumanActionKey } from "../../action/AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanActionContext } from "../../action/IAutoMovieMotionHumanActionContext";
import type { IAutoMovieMotionHumanTemplate } from "../../action/IAutoMovieMotionHumanTemplate";
import type { IAutoMovieMotionHumanVariation } from "../../authoring/IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionHumanHandToFace } from "../../hand/IAutoMovieMotionHumanHandToFace";

/**
 * One playing of a template in a chain: the template function itself, its
 * parameters, and what the composition must know before the motion is prepared.
 * Everything else about the motion is in what the template returns.
 *
 * Modeled on three.js `AnimationMixer.clipAction(clip)`, which is handed the
 * clip it plays.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPlaying<P extends object = object> {
  /**
   * The act's name, shown in refusals and keying its draws, such as `walk`.
   * Give one act the same name wherever it plays.
   */
  name: AutoMovieMotionHumanActionKey;

  /** The template function. */
  template: IAutoMovieMotionHumanTemplate<P>;

  /** Its parameters. */
  params: P;

  /** A name other acts sync to; none when absent. */
  anchor?: string;

  /** What it needs of the grasp taken before it; nothing when absent. */
  demands?: readonly IAutoMovieMotionHumanPlaying.IDemand[];

  /** The held point and aim this action will require of an earlier grasp. */
  presentation?: IAutoMovieMotionHumanPlaying.IPresentation;

  /** What it plants on a surface as it is entered; nothing when absent. */
  plant?: IAutoMovieMotionHumanActionContext.IPlant;

  /** What it takes out of flight; nothing when absent. */
  catching?: IAutoMovieMotionHumanPlaying.ICatching;

  /** The skill differences its studies measured; none when absent. */
  discipline?: IAutoMovieMotionHumanVariation.IDiscipline;

  /**
   * The performers and entities it reads, by id, so each is placed or planned
   * first; those it meets when absent.
   */
  reads?: readonly string[];
}

/** The parts of a playing. */
export namespace IAutoMovieMotionHumanPlaying {
  /** A future presentation of a prop. Target frames remain live references. */
  export interface IPresentation {
    /** The prop's subject. */
    prop: string;

    /** The holding hand, defaulting to the performer's dominant hand. */
    side?: AutoMovieHumanSide;

    /** The primary handle already held at presentation. */
    handle: string;

    /** The affordance brought to the face. */
    point: string;

    /** The facing site and the target it must frame. */
    aim: IAutoMovieMotionHumanHandToFace.IAim;

    /** The handle the free hand takes for support, if any. */
    other?: string;
  }

  /** What one hand's grip of a prop must be able to place or operate. */
  export interface IDemand {
    /** The held prop. */
    prop: string;

    /** The holding hand; the performer's dominant hand when absent. */
    side?: AutoMovieHumanSide;

    /**
     * Prepare the fixed goal at the earlier action's entry, then read each
     * candidate grip's required poses from it.
     */
    prepare(
      context: Pick<IAutoMovieMotionHumanActionContext, "body" | "prop" | "offset">,
    ): IAutoMovieMotionHumanActionContext.Demands | undefined;
  }

  /** A prop taken out of flight. */
  export interface ICatching {
    /** The prop. */
    prop: string;

    /** The hands that catch. */
    hands: readonly AutoMovieHumanSide[];
  }
}
