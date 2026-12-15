# Pickup clearance and placement search

## Reproduction

At `70e51b568f`, [unit job 152158948017](https://github.com/samchon/automovie/actions/runs/49431912189/job/152158948017)
refused the left arm separating mounted dice at 0.182986 s and the right
arm picking up a bottle after walking at 0.386169 s (film 4.103303 s).
The shoulder angle in each refusal cannot identify the offending bones or
the penetration depth. A second request for strain used the same default
arm policy and generated no new path.

Comparing the [profile](https://github.com/samchon/automovie/actions/runs/49431912258/artifacts/16828994555)
with the [previous profile](https://github.com/samchon/automovie/actions/runs/49408271605/artifacts/16816383758)
by matching configuration gives 101 new arm refusals, including 12 carrier
withdrawals. Of these, 67 previously met the timing budget and 34 ran slowly.
The new checks inspected poses that previously escaped inspection. The old
results cannot establish collision-free motion.

## Search and admission

Keep the grip and finger tracks together. Check the approach quarters,
closure, separation from the support, lift and outgoing pose with both
directions of every arm pair, the reference depths and the existing SELF
allowance. Report the worst directed pair, reference depth, excess
in millimetres and both clocks. Reuse the pair list across poses and
recompute the posed colliders for each trial.

At a blocked key, fit the elbow with the other hand present. For a proximal
collision try the fitted swivel and twist, then search outward around the
shoulder-to-wrist line. Project the joints through the playback limits.
Reject changes to the held hand's position or attitude outside the existing
tolerances. Before closure a free wrist can also move along a descent
direction estimated from the angular collision score. Bound each step by
the forearm radius. A flat score allows a bounded search away from the
obstacle toward the shoulder.

Add each offset as a minimum-jerk excursion between fixed poses.
Sample the changed part again with the original fingers, opposite hand and
supports, adding one subdivision on either side of the new keys. Check
the displayed bones after composition as well. A cut owns only the instants
before its end. The following action owns the boundary. A failed displayed
check follows the existing attempted-action and custody rollback path.

The local references were ozz-animation `744eb9d99f60`,
`src/animation/runtime/ik_two_bone_job.cc` (pole alignment and axial twist),
and Drake `a09e1934c7ef`, `multibody/inverse_kinematics/inverse_kinematics.cc`
(independent position, orientation and minimum-distance constraints).
The existing analytic two-bone solver keeps the search local to preparation.
The bounded search can miss solutions. Sampled checks cannot prove clearance
for every instant. Blended and attached tracks keep their existing refusal
path because a world-space correction does not describe their local goals.

## Bound the repair before fitting

The [unit run](https://github.com/samchon/automovie/actions/runs/49431912189) and [profile](https://github.com/samchon/automovie/actions/runs/49431912258) predate the repair in `301f9f0d0c`. They establish the original refusals. They do not measure the cost of the repair.

Use the shorter side of the excursion to bound twist and wrist displacement. A stop-to-stop minimum-jerk change of magnitude D over h seconds peaks at 1.875 D/h. Apply the elbow pronation limit to the twist and the daily reach speed to a free wrist offset. A terminal key has only an incoming side.

The swivel increment sets search resolution. Dividing it by the arm frame interval excluded even the first candidate on flanks shorter than 62.5 ms. Search both directions through a half-turn. After a candidate clears the obstruction, compare displayed shoulder and elbow travel against the per-axis limits and the original travel on the same intervals. Keep the frame grid, the thirds of each flank and all authored keys. A four-unit minimum-jerk change over 30 ms averages 232.1 units/s in the middle third but peaks at 250, above the shoulder limit of 233.

Between consecutive authored keys and repair boundaries, interpolate the displayed coordinates at seven equally spaced instants up to one frame apart. Use Newton differences as in [SciPy KroghInterpolator at e29dcb6](https://github.com/scipy/scipy/blob/e29dcb6/scipy/interpolate/_polyint.py#L332-L359). Seven values recover a polynomial through degree six, the maximum prepared curve degree. Compare absolute velocity at endpoints and acceleration roots with the limit and the original peak in that window. Reuse common reads within each candidate and retain original reads across candidates. Nonlinear inverse kinematics and joint clamps can depart from the interpolant. This check cannot certify all continuous peaks on such paths. Measure playback cost and inspect short repairs in the full round.

Check the resulting curve as well. Preserve the pace already specified by the original path when faster than the correction allowance. Compute the maximum speed on the affected interval at endpoints and stationary points of squared velocity. [Ruckig `14c9814ff00e`](https://github.com/pantor/ruckig/blob/14c9814ff00e/include/ruckig/profile.hpp#L217-L255) checks velocity at interior zero acceleration. For a vector, solve for the zeros of velocity dotted with acceleration using the engine's polynomial roots. The velocity bound applies to the prepared coordinates. Clinical angles after inverse kinematics can vary nonlinearly.

Reuse earlier clear samples outside a correction only when the input pose is unchanged, following [MuJoCo `da8449a12f4c`](https://github.com/google-deepmind/mujoco/blob/da8449a12f4c/src/engine/engine_forward.c#L2628-L2652) and its dependency rule for `mj_forwardSkip`. Inspect new subdivision points and the repaired span with the ordinary posture reader. During the hold, compare the wrist against the original displayed grip on the arm grid and at curve keys. Keep the independent composed collision check at the union of these instants. This sampled check does not certify continuous clearance or wrist contact between reads.

## Placement and verification

At `bcfa66d6a6`, the local batch still found the mounted die and walking bottle blocked by upper-arm contact with the spine, exceeding the skin allowance by 3.43 and 4.69 mm. A fingertip also crossed a thigh. Swivelling about the wrist line cannot move the tip of a hand whose frame stays fixed. The free approach can move the wrist until closure. The grip thereafter retains its position and attitude checks.

The original subdivision halved the available movement time each time it halved the probe spacing. On the first approach collision, merge the quarters, midpoints, authored arm keys and arm frame grid. Scan both ways to the nearest clear sample or fixed boundary and choose the largest angular excess in that run. The correction can use the time from the entered arm to closure, bounded by the track and any previously accepted repair keys. Invalidate every interior sample and recheck the changed peak. A closure repair retains its prior incoming interval up to the last fixed key. Later verification still reads the extra excursion probes and checks the composed pose.

The local MoveIt2 reference [validateAndImproveInterval at 5399d2990c18](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/cartesian_interpolator.cpp#L63) preserves both endpoint states and refines a failed midpoint. Here the measured peak supplies the new fixed key. This spends extra preparation reads on failed approaches and can miss a feasible path if an earlier repair constrains a later one. A clear approach keeps its original probe count. Diagnostics distinguish unsupported tracks, exhausted candidates, rate rejection and residual contact after composition.

The dinner batch also reported left middle finger contact with the thigh at put-down. Deleting a goal can retain carrying angles from the entry. An ordinary seated return now uses the seated thigh surface, palm heading and flat thumb. The stationary arm trajectory receives the fitted resting goal at its endpoint. Tracked receivers retain their bend throughout. The refusal includes placement, opening completion and return times so the next run can distinguish a carry failure from a return failure.

For a spoon already held away from the requested ready frame, a first key at zero required an instantaneous wrist change. Divide the existing loading time according to the two aimed movement times and make the ready key internal. Keep the entered grip, public loading cue, food transfer and lift times. Short moves share the timing model's minimum amplitude. A large reorientation over a short authored interval may still be refused.

For free yaw, rank each reachable heading by fitted miss plus authored
preference at the current stance. Yield a strict winner early when every
other preference already exceeds its score. If more candidates are needed,
fit each remaining heading once and sort stably. Changing the stance starts
a fresh ranking. Keep the first candidate for stance recruitment and check
both placement points for alternatives.

Run the mounted dice, walking bottle, seated pickup, opposite-hand hold,
carrier withdrawal, interrupted reach and impossible grasp cases together.
Compare matching completed profile rows, refusals, preparation cost and
final contact checks. Include reverse reads of repaired curves, equal-score
heading order and the refusal pair diagnostics. Runtime recovery counts,
final contact quality and cost remain unverified.

The new regressions cover invalidation across earlier checks, fixed repair keys and an out-and-back spoon move with equal distances. Run them with ball-yard and dinner across the affected bodies. Inspect the first rejection and downstream cues, especially placement versus retreat and spoon loading. These paths and their preparation cost await batch verification.

## Coupled approach corrections

At `eca3e065bc`, local session `36474` still reported two pelvis penetrations of 6.96 and 8.39 mm beyond the allowance. The walking pickup exceeded the upper arm allowance by 10.14 mm at film time 4.135 s and exhausted candidates after the rate check. Session `3210` reported forearm and thumb collisions in all four ball-yard takes. The later throw and pass errors followed the failed acquisition.

The wrist-only projection reset both rotation changes. In the free approach, a clinical or clamped wrist can turn the fingers with the elbow. Try the translation alone first. If it fails, take central differences of the maximum displayed penetration over wrist position, swivel and forearm twist together. Express translation and angle in their respective film refinement units. As in [Drake's minimum distance constraint at a09e1934c7ef](https://github.com/RobotLocomotion/drake/blob/a09e1934c7ef/multibody/inverse_kinematics/minimum_distance_lower_bound_constraint.cc), evaluate the candidate pairs at one configuration. The arm audit uses the worst excess, so a change of active pair can still stall the projection. [Ozz at 744eb9d99f60](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f60/src/animation/runtime/ik_two_bone_job.cc#L225) separates pole alignment and axial rotation. Keep the prepared arm's mirrored swivel and clinical twist conventions here.

After a failed local repair between fixed keys, allow one more attempt across the free approach bounded by the track, entry and closure. Keep each earlier correction in the source curve. Check its peak again on the trial posture, compare both flanks against the original joint rates and invalidate all changed interior reads. Every successful repair still consumes a distinct site on the finite grid. The coupled fit uses at most eight projection rounds per seed and eight swivel steps in each direction. It adds preparation work only on failed approaches. Refusals distinguish excursion bounds, frame miss, collision, curve speed, earlier peak and replay rejection counts. These count candidate submissions, excluding stalled projections.

Repeat the three unit failures and four ball-yard takes with the unchanged grip and rate checks. Verify the reopened interval and the combined translation and rotation against the synthetic regressions. Cost, successful recovery and visual quality remain unverified pending the batch.

## Approach speed and neighbouring keys

At `7cd72809d2`, session `98587` refused the mounted die and walking pickup. Session `96280` refused all four ball-yard approaches and dinner take 2. The dinner approach exceeded the skin allowance by 7.78 mm and recorded 54 playback rejections. A rejected approach can mask a later grip or transport failure.

Use the arm audit's maximum shoulder angle to select both the instant and the directed pair. On a blocked pose only, revisit the same placed colliders until the first pair reaches that maximum. Project the free wrist against the angular penetration, the wrist position error after joint limits and the available excursion. Divide positional errors by arm length to express them in radians.

[TrajOpt 23335de0a682](https://github.com/tesseract-robotics/trajopt/blob/23335de0a682/trajopt/src/problem_description.cpp#L1212) applies `JointVelTermInfo::hatch` to adjacent waypoints and `CollisionTermInfo::hatch` to free and fixed poses. Here the coupled projection can activate a rejected secant, derivative window or curve speed term within the same eight rounds. Differentiate that term on its own interval. Recheck the full path before accepting the trial. The joint checks include wrist flexion and deviation on both flanks. The elbow abduction and wrist twist remain fixed by the rig.

Following the midpoint subdivision in MoveIt2's `validateAndImproveInterval` at `5399d2990c18`, a rejected free approach can place its correction maximum at either flank midpoint. Divide the fitted offset by the minimum-jerk weight at the obstruction so the wrist still passes through the fitted point. Inspect the added summit, earlier peaks and the full speed and playback grids. Entry, closure and the grasp stay fixed. This can require two more curve trials per clear pose and may still miss a feasible correction when several intervals bind together. The next batch must check preparation cost, contact, reverse reads and all affected takes. No timing improvement or successful recovery is established yet.
