# Pose keys and foot support

The [motion profile](https://github.com/samchon/automovie/actions/runs/49350451597) and [website check](https://github.com/samchon/automovie/actions/runs/49350451747/job/151869985870) ran against PR head `546d5aa0c1`. The profile recorded the merge revision `83fbbb1132`. Across 16 refused takes in five scenes, the first findings comprised seven key failures, five reach failures, two elbow failures and two missing anchors. The complete diagnostics contained 35 key failures, 12 guard failures and 31 missing anchors. A producer can fail after its anchor was authored. Follow the scheduler's `causedBy` to the failed producer and retain independent errors.

## Playback at a key

[ozz-animation 744eb9d](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc) reports target reach separately from joint corrections. Its softening can move a target. AutoMovie keeps exact targets fixed. [The bend fit](../../packages/core/src/internal/motion-chain/prepareFitChainBend.ts) distinguishes invalid source geometry, an undefined target direction, no hinge candidate and a different winning bend. A smaller endpoint residual alone cannot certify a swivel for playback.

For an independent key, [recover the alternative](../../packages/motions/src/internal/limb-chain-placement/replayHumanLimbAlternative.ts) in the original fit workspace. Read the nearest bend branch and swivel at the displayed endpoint, then place that branch once at the requested endpoint. Reject a different branch, an obstructed or clamped placement, a shortfall or an endpoint outside the existing position or rotation limits. A continued arc or a contact re-aim keeps its own solve. The extra inversion and placement apply only to a cold key where the hinge lost. Guard targets and the arm fit share the resolved entry pose, including inherited trunk joints.

## Foot observations

[Select both legs](../../packages/motions/src/internal/body-kinematics/prepareSelectHumanPostureGoals.ts) when observing only their descendants. The root and trunk are already assembled, legs fit before independent arms and both legs preserve the first refusal. Hand contact and planting alone cannot affect these frames. Keep the full fit for attached goals, explicit clearance, reference or seed data, digit goals and continuation. [Heel targets](../../packages/motions/src/internal/body-kinematics/prepareSupportKeyHeels.ts) reuse the two resolved foot frames and inspect the preferred sole only when the target needs it. A raised heel may replace a retained flat heel without resolving the preferred posture again.

## Verification

The earlier profile had 53 takes whose preparation alone exceeded the film duration. It did not attribute time to these functions. Compare all 16 refused takes and the other four takes from the same scenes, the original 24 Hz foot samples, arm and leg round trips, blocked alternatives, exact reach refusals and the floor support suite. Record preparation and sampling separately. No local timing or rendered result is available from this implementation batch.
