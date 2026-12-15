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
allowance. Report the first failed directed pair, reference depth, excess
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

Add the offsets as minimum-jerk polynomials between neighbouring checks.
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

## Placement and verification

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
