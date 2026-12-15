# Partner contact during motion

The [unit run](https://github.com/samchon/automovie/actions/runs/49431912189/job/152158948017) and [motion profile](https://github.com/samchon/automovie/actions/runs/49431912258) cover `70e51b568f`. The profile measures preparation and sampling. The [farewell checks](../../gallery/src/checks/checkFarewellScene.ts) also inspect penetration, event timing and continuity after playback.

## Supported walking

The arms reached together, but the three walks ended at 5.041296, 4.999650 and 5.027134 seconds in the mixed-build reproduction. A hand following the shorter route missed the last contact by 6.473 mm. [Prepare both phases](../../packages/motions/src/internal/coupled-choreography/prepareSupportWalk.ts) through the shared timing operation. Account for each performer's entry offset during the drape. Place each prepared route over the longest walk duration without changing its distance. This applies the common-duration rule in Ruckig `14c9814ff00e`, `include/ruckig/calculator_target.hpp`, `synchronize`, independently to the two phases.

The first grip also missed by 2.875 µm. Its requested 1 µm contact distance was below the 1 mm wrist refinement threshold. [Meeting keys](../../packages/motions/src/internal/meeting-contacts/fitHumanMeetingLinkHand.ts) now pass their point tolerance into refinement where the wrist may turn. The opening bearing still keeps its assigned wrist. The [point fit](../../packages/core/src/internal/digit-reach/prepareFitDigitToTarget.ts) scales the convergence step in degrees by the requested distance divided by the sum of the Jacobian column lengths in metres per degree. This bounds the linearized displacement for a given maximum joint correction. Measure the actual residual after projection. Active bounds, finite differences and secondary tasks retain their original resolution. Ceres `70d6efc7c756`, `internal/ceres/trust_region_minimizer.cc`, separates parameter convergence from objective convergence. Its parameter norm alone does not express a distance at the hand.

## Hand paths

[Touch preparation](../../packages/motions/src/internal/touch-contact/prepare-human-touch-action/act.ts) retains an admitted path. On refusal, a resting palm can try zero spin about the normal. A tap with a short lift can approach and leave through that lift. A free elbow can change its bend. Each trial passes through the same swept arm and finger checks with the partner present. A fixed tangent constrains the wrist more than omitting its rotation constraint. A diagnostic run that omitted the constraint cannot establish feasibility for a fixed tangent. Drake `a09e1934c7ef`, `multibody/inverse_kinematics/inverse_kinematics.cc`, keeps position and minimum distance constraints distinct. Both apply throughout the trial here.

An arm-wrestling candidate can expose a partial pose after a refused fit. [Check admission](../../packages/motions/src/internal/coupled-choreography/prepareTabletopArmWrestle.ts) before reading the planted arm or measuring a turn. Only the selected bearings and turns contribute warnings.

## Verification gaps

Check both support-walk casts in reverse order as well as forward. Check every open-hand row independently, both stationary and moving shoulder presses, and the two seated arm-wrestling casts. Measure the extra trajectory trials on refused takes. Check all four variants of pursuit, both victory scenes and farewell. The farewell spacing of 0.615 m is a staging trial between the 0.60 m neck overlap and the 0.63 m reach refusal. Preserve the 1.21 m hand meeting distance and the 0.53 m longitudinal gap to the third performer. The displayed contacts, timing and preparation costs remain unverified.
