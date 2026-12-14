# When to stop a motion solve

Use this experiment after [resolving contact goals and event poses](plan.md). No plateau ratio has been validated for the [checkpoint solver](../../packages/motions/src/internal/sequential-convex/prepareHumanSequentialConvexMinimise.ts).

## Distinguish the causes

| Observation | Next action |
| --- | --- |
| An immutable starting pose already overlaps an obstacle | Report the starting geometry to the owner of the preceding pose. Changing later tangents cannot move that endpoint. |
| A required point exceeds a proven reach bound | Retain the measured bound, frame, contact offset and event time. Check whether translation, pivot, a free axis or allowed retiming changes the bound before refusing. |
| A swing guide competes with a required support | Check the actual holding contacts using the existing [support policy](../../packages/motions/src/internal/support-contacts/prepareSupportKeySolved.ts). Keep authored mandatory constraints and report which target failed. |
| A second attempt has identical inputs and deterministic output | Share its result within the preparation. Include the active constraints, initial pose, target frames, timing, solver settings and branch preference in the comparison. |
| A merit round ends with little progress | Record the active rows, physical residuals, box, accepted step and reason for ending. Continue the reference solve for comparison. |

## Why the previous threshold is unsafe

The [earlier proposal](https://github.com/samchon/automovie/blob/6e5eef9ea8/.wiki/optimization/fail-fast.md) flagged a greatest violation at least 0.98 times the preceding value after a tenfold penalty increase. That scalar can hide a change of limiting contact, two different poses or a later useful step. Even a convex penalty problem can stay at one endpoint for two prices and move at a third. Minimize `150x + p(1 - x)` on `0 ≤ x ≤ 1`. At prices 10 and 100 the optimum is 0 and the violation is 1. At 1,000 the optimum is 1 and the violation vanishes.

The [dm_control IK routine](https://github.com/google-deepmind/dm_control/blob/main/dm_control/utils/inverse_kinematics.py) compares error with the joint update magnitude. Its criterion concerns progress within that algorithm. It supplies no bound on what a subsequent AutoMovie penalty round can achieve. The [solver study](../oss/solver-speed.md) also distinguishes an acceptable approximate solution from a refusal.

## Evidence and evaluation

[Run 48296022789](../performance/motion-baseline.md) recorded failed tests taking 172.9, 136.2 and 113.9 s. The [December 10 sample](rebaseline.md) measured 477 ms per infeasible whole-body fit and 66 to 83 ms per feasible fit in a different workload. Neither record identifies the number of futile escalations. Check row units first. The #5004 correction converted the tolerance to the same scale as the body-fit rows.

For the next run, record the proposed stopping point without ending the reference solve. Include late successes, changing active contacts, near-limit reaches, blocked approaches and recoveries. Record solver termination, final physical feasibility, downstream admission, playable duration and diagnostics independently. A stalled internal solve may still lead to a successful recovery.

Reject a proposed stop that loses a feasible result, shortens an admitted prefix, changes an established refusal or moves a contact outside the original tolerance. Measure total time including later retries. A plateau can suggest another seed or a bounded local repair. An early refusal needs an independently justified impossibility or an explicit exhaustion policy. Preserve the actual termination reason and review any public status addition under [development conventions](../../.agents/skills/development/convention.md).
