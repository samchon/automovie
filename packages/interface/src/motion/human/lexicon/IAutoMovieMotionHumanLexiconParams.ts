import type { IAutoMovieMotionHumanActionContext } from "../action/IAutoMovieMotionHumanActionContext";
import type { IAutoMovieMotionHumanLexiconArcheryParams } from "./IAutoMovieMotionHumanLexiconArcheryParams";
import type { IAutoMovieMotionHumanLexiconBladeParams } from "./IAutoMovieMotionHumanLexiconBladeParams";
import type { IAutoMovieMotionHumanLexiconBoltActionParams } from "./IAutoMovieMotionHumanLexiconBoltActionParams";
import type { IAutoMovieMotionHumanLexiconCarriedParams } from "./IAutoMovieMotionHumanLexiconCarriedParams";
import type { IAutoMovieMotionHumanLexiconDefenceParams } from "./IAutoMovieMotionHumanLexiconDefenceParams";
import type { IAutoMovieMotionHumanLexiconDrillParams } from "./IAutoMovieMotionHumanLexiconDrillParams";
import type { IAutoMovieMotionHumanLexiconEmblemParams } from "./IAutoMovieMotionHumanLexiconEmblemParams";
import type { IAutoMovieMotionHumanLexiconFirearmParams } from "./IAutoMovieMotionHumanLexiconFirearmParams";
import type { IAutoMovieMotionHumanLexiconFloorFallParams } from "./IAutoMovieMotionHumanLexiconFloorFallParams";
import type { IAutoMovieMotionHumanLexiconFloorRollParams } from "./IAutoMovieMotionHumanLexiconFloorRollParams";
import type { IAutoMovieMotionHumanLexiconGaitParams } from "./IAutoMovieMotionHumanLexiconGaitParams";
import type { IAutoMovieMotionHumanLexiconGunDrillParams } from "./IAutoMovieMotionHumanLexiconGunDrillParams";
import type { IAutoMovieMotionHumanLexiconGymnasticsParams } from "./IAutoMovieMotionHumanLexiconGymnasticsParams";
import type { IAutoMovieMotionHumanLexiconHabitParams } from "./IAutoMovieMotionHumanLexiconHabitParams";
import type { IAutoMovieMotionHumanLexiconLabourParams } from "./IAutoMovieMotionHumanLexiconLabourParams";
import type { IAutoMovieMotionHumanLexiconManipulateParams } from "./IAutoMovieMotionHumanLexiconManipulateParams";
import type { IAutoMovieMotionHumanLexiconMusketDrillParams } from "./IAutoMovieMotionHumanLexiconMusketDrillParams";
import type { IAutoMovieMotionHumanLexiconPoseParams } from "./IAutoMovieMotionHumanLexiconPoseParams";
import type { IAutoMovieMotionHumanLexiconPrecisionSportParams } from "./IAutoMovieMotionHumanLexiconPrecisionSportParams";
import type { IAutoMovieMotionHumanLexiconPursuitParams } from "./IAutoMovieMotionHumanLexiconPursuitParams";
import type { IAutoMovieMotionHumanLexiconRegraspParams } from "./IAutoMovieMotionHumanLexiconRegraspParams";
import type { IAutoMovieMotionHumanLexiconRevolverParams } from "./IAutoMovieMotionHumanLexiconRevolverParams";
import type { IAutoMovieMotionHumanLexiconRideParams } from "./IAutoMovieMotionHumanLexiconRideParams";
import type { IAutoMovieMotionHumanLexiconSocialParams } from "./IAutoMovieMotionHumanLexiconSocialParams";
import type { IAutoMovieMotionHumanLexiconSportCarryParams } from "./IAutoMovieMotionHumanLexiconSportCarryParams";
import type { IAutoMovieMotionHumanLexiconSportGymParams } from "./IAutoMovieMotionHumanLexiconSportGymParams";
import type { IAutoMovieMotionHumanLexiconSportParams } from "./IAutoMovieMotionHumanLexiconSportParams";
import type { IAutoMovieMotionHumanLexiconSportThrowParams } from "./IAutoMovieMotionHumanLexiconSportThrowParams";
import type { IAutoMovieMotionHumanLexiconSportWorkoutParams } from "./IAutoMovieMotionHumanLexiconSportWorkoutParams";
import type { IAutoMovieMotionHumanLexiconStageFightParams } from "./IAutoMovieMotionHumanLexiconStageFightParams";
import type { IAutoMovieMotionHumanLexiconStanceParams } from "./IAutoMovieMotionHumanLexiconStanceParams";
import type { IAutoMovieMotionHumanLexiconStrikeParams } from "./IAutoMovieMotionHumanLexiconStrikeParams";
import type { IAutoMovieMotionHumanLexiconSupportParams } from "./IAutoMovieMotionHumanLexiconSupportParams";
import type { IAutoMovieMotionHumanLexiconSwordParams } from "./IAutoMovieMotionHumanLexiconSwordParams";
import type { IAutoMovieMotionHumanLexiconThrownWeaponParams } from "./IAutoMovieMotionHumanLexiconThrownWeaponParams";
import type { IAutoMovieMotionHumanLexiconUpperDressParams } from "./IAutoMovieMotionHumanLexiconUpperDressParams";
import type { IAutoMovieMotionHumanLexiconUpperFaceParams } from "./IAutoMovieMotionHumanLexiconUpperFaceParams";
import type { IAutoMovieMotionHumanLexiconUpperGestureParams } from "./IAutoMovieMotionHumanLexiconUpperGestureParams";
import type { IAutoMovieMotionHumanLexiconUpperPhraseParams } from "./IAutoMovieMotionHumanLexiconUpperPhraseParams";
import type { IAutoMovieMotionHumanLexiconUpperRestParams } from "./IAutoMovieMotionHumanLexiconUpperRestParams";
import type { IAutoMovieMotionHumanLexiconUpperToolParams } from "./IAutoMovieMotionHumanLexiconUpperToolParams";
import type { IAutoMovieMotionHumanLexiconUpperTouchParams } from "./IAutoMovieMotionHumanLexiconUpperTouchParams";
import type { IAutoMovieMotionHumanLexiconWeaponFirearmParams } from "./IAutoMovieMotionHumanLexiconWeaponFirearmParams";
import type { IAutoMovieMotionHumanLexiconWeaponMeleeParams } from "./IAutoMovieMotionHumanLexiconWeaponMeleeParams";

/**
 * The open parameters of every installed Human lexicon row, by family and then
 * by the row's export key: what a row leaves to the author after the parameters
 * it fixes, each with its law's own default, unit and required status.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconParams {
  /**
   * Export-name to open parameters for the emblem family.
   */
  emblem: IAutoMovieMotionHumanLexiconEmblemParams;

  /**
   * Export-name to open parameters for the habit family.
   */
  habit: IAutoMovieMotionHumanLexiconHabitParams;

  /**
   * Export-name to open parameters for the stance family.
   */
  stance: IAutoMovieMotionHumanLexiconStanceParams;

  /**
   * Export-name to open parameters for the pose family.
   */
  pose: IAutoMovieMotionHumanLexiconPoseParams;

  /**
   * Export-name to open parameters for the gait family.
   */
  gait: IAutoMovieMotionHumanLexiconGaitParams;

  /**
   * Export-name to open parameters for the pursuit family.
   */
  pursuit: IAutoMovieMotionHumanLexiconPursuitParams;

  /**
   * Export-name to open parameters for the social family.
   */
  social: IAutoMovieMotionHumanLexiconSocialParams;

  /**
   * Export-name to open parameters for the stageFight family.
   */
  stageFight: IAutoMovieMotionHumanLexiconStageFightParams;

  /**
   * Export-name to open parameters for the drill family.
   */
  drill: IAutoMovieMotionHumanLexiconDrillParams;

  /**
   * Export-name to open parameters for the blade family.
   */
  blade: IAutoMovieMotionHumanLexiconBladeParams;

  /**
   * Export-name to open parameters for the firearm family.
   */
  firearm: IAutoMovieMotionHumanLexiconFirearmParams;

  /**
   * Export-name to open parameters for the labour family.
   */
  labour: IAutoMovieMotionHumanLexiconLabourParams;

  /**
   * Export-name to open parameters for the ride family.
   */
  ride: IAutoMovieMotionHumanLexiconRideParams;

  /**
   * Export-name to open parameters for the carried family.
   */
  carried: IAutoMovieMotionHumanLexiconCarriedParams;

  /**
   * Export-name to open parameters for the sport family.
   */
  sport: IAutoMovieMotionHumanLexiconSportParams;

  /**
   * Export-name to open parameters for the sportGym family.
   */
  sportGym: IAutoMovieMotionHumanLexiconSportGymParams;

  /**
   * Export-name to open parameters for the sportCarry family.
   */
  sportCarry: IAutoMovieMotionHumanLexiconSportCarryParams;

  /**
   * Export-name to open parameters for the floorRoll family.
   */
  floorRoll: IAutoMovieMotionHumanLexiconFloorRollParams;

  /**
   * Export-name to open parameters for the floorFall family.
   */
  floorFall: IAutoMovieMotionHumanLexiconFloorFallParams;

  /**
   * Export-name to open parameters for the support family.
   */
  support: IAutoMovieMotionHumanLexiconSupportParams;

  /**
   * Export-name to open parameters for the sportSwing family: the precision
   * strokes that meet a real ball with a held bat, racket, club, stick or cue,
   * or the bare hand.
   */
  sportSwing: IAutoMovieMotionHumanLexiconPrecisionSportParams;

  /**
   * Export-name to open parameters for the sportThrow family.
   */
  sportThrow: IAutoMovieMotionHumanLexiconSportThrowParams;

  /**
   * Export-name to open parameters for the sportWorkout family.
   */
  sportWorkout: IAutoMovieMotionHumanLexiconSportWorkoutParams;

  /**
   * Export-name to open parameters for the gymnastics family.
   */
  gymnastics: IAutoMovieMotionHumanLexiconGymnasticsParams;

  /**
   * Export-name to open parameters for the sword family.
   */
  sword: IAutoMovieMotionHumanLexiconSwordParams;

  /**
   * Export-name to open parameters for the weaponFirearm family.
   */
  weaponFirearm: IAutoMovieMotionHumanLexiconWeaponFirearmParams;

  /**
   * Export-name to open parameters for the weaponMelee family.
   */
  weaponMelee: IAutoMovieMotionHumanLexiconWeaponMeleeParams;

  /**
   * Export-name to open parameters for the manipulate family.
   */
  manipulate: IAutoMovieMotionHumanLexiconManipulateParams;

  /**
   * Export-name to open parameters for the regrasp family.
   */
  regrasp: IAutoMovieMotionHumanLexiconRegraspParams;

  /**
   * Export-name to open parameters for the upperPhrase family.
   */
  upperPhrase: IAutoMovieMotionHumanLexiconUpperPhraseParams;

  /**
   * Export-name to open parameters for the upperGesture family.
   */
  upperGesture: IAutoMovieMotionHumanLexiconUpperGestureParams;

  /**
   * Export-name to open parameters for the upperRest family.
   */
  upperRest: IAutoMovieMotionHumanLexiconUpperRestParams;

  /**
   * Export-name to open parameters for the upperTouch family.
   */
  upperTouch: IAutoMovieMotionHumanLexiconUpperTouchParams;

  /**
   * Export-name to open parameters for the upperFace family.
   */
  upperFace: IAutoMovieMotionHumanLexiconUpperFaceParams;

  /**
   * Export-name to open parameters for the upperDress family.
   */
  upperDress: IAutoMovieMotionHumanLexiconUpperDressParams;

  /**
   * Export-name to open parameters for the upperTool family.
   */
  upperTool: IAutoMovieMotionHumanLexiconUpperToolParams;

  /**
   * Export-name to open parameters for the strike family.
   */
  strike: IAutoMovieMotionHumanLexiconStrikeParams;

  /**
   * Export-name to open parameters for the defence family.
   */
  defence: IAutoMovieMotionHumanLexiconDefenceParams;

  /**
   * Export-name to open parameters for the thrownWeapon family.
   */
  thrownWeapon: IAutoMovieMotionHumanLexiconThrownWeaponParams;

  /**
   * Export-name to open parameters for the gunDrill family.
   */
  gunDrill: IAutoMovieMotionHumanLexiconGunDrillParams;

  /**
   * Export-name to open parameters for the musketDrill family.
   */
  musketDrill: IAutoMovieMotionHumanLexiconMusketDrillParams;

  /**
   * Export-name to open parameters for the boltAction family.
   */
  boltAction: IAutoMovieMotionHumanLexiconBoltActionParams;

  /**
   * Export-name to open parameters for the revolver family.
   */
  revolver: IAutoMovieMotionHumanLexiconRevolverParams;

  /**
   * Export-name to open parameters for the archery family.
   */
  archery: IAutoMovieMotionHumanLexiconArcheryParams;
}

/** The contracts of the lexicon's open parameters. */
export namespace IAutoMovieMotionHumanLexiconParams {
  /**
   * Parameters accepted by a named law's plan; never when the member is not a
   * law.
   */
  export type Of<Member> = Member extends {
    /**
     * Action-law name required for structural recognition by this
     * parameter-extraction utility.
     */
    name: string;
    /**
     * Planning function whose context parameter determines the extracted
     * parameter type; never invoked by this type utility.
     */
    plan: (context: IAutoMovieMotionHumanActionContext<infer P>) => unknown;
  }
    ? P
    : never;

  /**
   * Only a namespace's law-valued keys, mapped to the open parameters their
   * plan accepts.
   */
  export type Space<S> = {
    [K in keyof S as [Of<S[K]>] extends [never] ? never : K]: Of<S[K]>;
  };

  /** Distribute the law-key projection across a union of contributed namespaces. */
  export type Rows<S> = S extends unknown ? Space<S> : never;

  /**
   * Merge contributed row records into one schema-readable object; shared keys
   * retain the union of their parameter types.
   */
  export type Merged<U> = {
    [K in U extends unknown ? keyof U : never]: U extends unknown
      ? K extends keyof U
        ? U[K]
        : never
      : never;
  };
}
