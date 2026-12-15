import type { IAutoMovieMotionHumanClinch } from "../interaction/IAutoMovieMotionHumanClinch";
import type { IAutoMovieMotionHumanCloseStrike } from "./IAutoMovieMotionHumanCloseStrike";
import type { IAutoMovieMotionHumanCrouch } from "../interaction/IAutoMovieMotionHumanCrouch";
import type { IAutoMovieMotionHumanGive } from "../interaction/IAutoMovieMotionHumanGive";
import type { IAutoMovieMotionHumanLieDown } from "../interaction/IAutoMovieMotionHumanLieDown";
import type { IAutoMovieMotionHumanPunch } from "./IAutoMovieMotionHumanPunch";
import type { IAutoMovieMotionHumanStageBladeFootwork } from "./IAutoMovieMotionHumanStageBladeFootwork";
import type { IAutoMovieMotionHumanStagger } from "../expression/IAutoMovieMotionHumanStagger";
import type { IAutoMovieMotionHumanStep } from "../../foot/IAutoMovieMotionHumanStep";
import type { IAutoMovieMotionHumanTouch } from "../interaction/IAutoMovieMotionHumanTouch";

/** The parameter and preset types of the family's methods. */
export namespace IAutoMovieMotionHumanStageFight {
  /**
   * The parameters of `stageBladeFootwork`: the law's own
   * `IAutoMovieMotionHumanStageBladeFootwork.IParams`, unchanged.
   */
  export type IStageBladeFootwork =
    IAutoMovieMotionHumanStageBladeFootwork.IParams;

  /**
   * The punch the `STAGE_PALM_STRIKE` preset fixes: the rear palm heel stopped
   * short at 0.85 of its delivery.
   */
  export type IStagePunchPreset = Pick<
    IAutoMovieMotionHumanPunch.IParams,
    "technique" | "hand" | "feint"
  >;

  /**
   * The close strike the `STAGE_HEADBUTT` preset fixes: the forehead stopped
   * short at 0.85 of its delivery.
   */
  export type IStageHeadbuttPreset = Pick<
    IAutoMovieMotionHumanCloseStrike.IParams,
    "technique" | "feint"
  >;

  /**
   * The touch the `SLAP` and `BACKHAND` presets fix: one tap swept across the
   * target.
   */
  export type ITapPreset = Pick<
    IAutoMovieMotionHumanTouch.IParams,
    "effector" | "kind" | "count" | "tangent"
  >;

  /**
   * The touch the `STAGE_SLAP` preset fixes: one tap across the cheek, half a
   * hand's length clear of it.
   */
  export type IStageSlapPreset = Pick<
    IAutoMovieMotionHumanTouch.IParams,
    "effector" | "kind" | "count" | "tangent" | "clear"
  >;

  /**
   * The touch the `SHOVE` and `GRAB` presets fix: one press or squeeze of the
   * palm.
   */
  export type IPressPreset = Pick<
    IAutoMovieMotionHumanTouch.IParams,
    "effector" | "kind" | "count"
  >;

  /** The touch the `POKE` preset fixes: a tap of the fingertips. */
  export type IPokePreset = Pick<
    IAutoMovieMotionHumanTouch.IParams,
    "effector" | "kind"
  >;

  /**
   * The touch the `CHOKE`, `HAIR_PULL` and `STRUGGLE` presets fix: one squeeze
   * of the palm held for a time.
   */
  export type IHoldPreset = Pick<
    IAutoMovieMotionHumanTouch.IParams,
    "effector" | "kind" | "count" | "hold"
  >;

  /** The hold, in seconds, the `RESTRAIN` and `HEADLOCK` presets fix. */
  export type IClinchPreset = Pick<IAutoMovieMotionHumanClinch.IParams, "hold">;

  /**
   * The body part and direction the `SLAPPED`, `GRABBED` and `LEAN_BACK`
   * presets fix.
   */
  export type IGivePreset = Pick<
    IAutoMovieMotionHumanGive.IParams,
    "part" | "way"
  >;

  /** The body part, direction and intensity the `PUSHED` preset fixes. */
  export type IPushedPreset = Pick<
    IAutoMovieMotionHumanGive.IParams,
    "part" | "way" | "intensity"
  >;

  /** The speed the `SHOVED` preset fixes for the receiver's stagger. */
  export type IShovedPreset = Pick<
    IAutoMovieMotionHumanStagger.IParams,
    "speed"
  >;

  /** The lie down the `DIVE_FOR_COVER` preset fixes: prone, held for a time. */
  export type IDivePreset = Pick<
    IAutoMovieMotionHumanLieDown.IParams,
    "kind" | "hold"
  >;

  /** The crouch the `DUCK` and `ESQUIVA` presets fix: a depth held for a time. */
  export type ICrouchPreset = Pick<
    IAutoMovieMotionHumanCrouch.IParams,
    "depth" | "hold"
  >;

  /** The direction and step count the `DODGE` preset fixes. */
  export type IFootworkPreset = Pick<
    IAutoMovieMotionHumanStep.IParams,
    "direction" | "steps"
  >;
}
