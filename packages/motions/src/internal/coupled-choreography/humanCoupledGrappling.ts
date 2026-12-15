import type {
  IAutoMovieMotionHumanGrapple,
  IAutoMovieMotionHumanMutual,
} from "@automovie/interface";

/*
 * The two-body compositions: carries with their lift and set-down, a supported
 * walk, and throws and takedowns, each a mutual record over shipped laws, with
 * no law per hold.
 *
 * - **carry**: the bearer performs `bearing` with the borne person named, the
 *   borne person `borne` on the bearer, so the pair is one coupled meeting: a
 *   fireman's carry (`overShoulder`), a piggyback, a cradle, a supported walk
 *   (`supported`), a drag, each with the lift into it and the set-down out of
 *   it as the borne body's support sequence.
 * - **throw**: the thrower takes a collar-and-sleeve grip and enters under the
 *   thrown body, its fulcrum lowered to the height of the thrown body's front
 *   (`clinch` with `under`, tsukuri), and the thrown person answers the pull
 *   through it (`perturb`) with the author's outcome, turning over the throw's
 *   fulcrum on the thrower when thrown. The pull itself is the performance's
 *   force input (`AutoMovieMotionHumanPerformance.IInput.forces`, sized by
 *   `AutoMovieMotionHumanForce.breaking` or `pull`), since a force starts no
 *   action.
 *
 * The fulcrum of each throw is the thrower's region the thrown body turns over
 * in the throw's common description: seoi-nage over the upper back and
 * shoulder, o-goshi over the hip at the lower back, o-soto-gari backward over
 * the reaping thigh, the single-leg takedown over the shoulder driven into the
 * hip.
 *
 * - **carry** also gives the dance's waist lift and overhead lift (`waistLift`,
 *   `overheadLift`: the lifted body coupled to the lifter, the overhead one
 *   held an arm's length above the shoulders).
 * - **supportWalk**: one person walked between two helpers, each with `bearing`
 *   on its side of a supported walk and the helped person `borne` on both, one
 *   coupled meeting of three roles.
 * - **helpUp**: helping someone up from the floor, both performing `support`, the
 *   helped hand gripping the helper's palm until the feet bear alone.
 * - **grappling**: both performers follow one authored grappling scene, including
 *   its lead side, result and clock.
 *
 * Arm wrestling is `HumanSocial.armWrestle` with the author's winner; the
 * loser's trunk turn the winner's torque gives is not planned. A tug of war has
 * no law.
 */
/**
 * Place both roles of an authored grappling scene on the same clock. The
 * performance registers the `grapple` law for both roles.
 *
 * Timing is the authored scene's clock (`IAutoMovieMotionHumanGrapple`); no
 * timing of its own.
 */
export function humanCoupledGrappling(): IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanGrapple.IScene,
  IAutoMovieMotionHumanGrapple.Role
> {
  return {
    name: "grappling",
    roles: ["initiator", "receiver"],
    act: (
      role: IAutoMovieMotionHumanGrapple.Role,
      params: IAutoMovieMotionHumanGrapple.IScene,
      cast: Readonly<Record<IAutoMovieMotionHumanGrapple.Role, string>>,
    ): IAutoMovieMotionHumanMutual.IAct => ({
      name: "grapple",
      params: {
        ...params,
        role,
        partner: role === "initiator" ? cast.receiver : cast.initiator,
      },
    }),
  };
}
