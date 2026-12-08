/**
 * A strike at no target: the effector is driven to the virtual point (a
 * target of kind `none`, `IAutoMovieMotionTargetShadow`) and back with no
 * contact, as in shadow work and drills in the air. No weapon is offered, and
 * the strike's event at `at` is `extended` instead of `contact`.
 */
export interface IAutoMovieMotionHumanWeaponExtend {
  /** The variant's tag. */
  type: "extend";
}
