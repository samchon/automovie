# Optimization plan for PR #5016

Use [6e5eef9ea8](https://github.com/samchon/automovie/commit/6e5eef9ea8) as the source checkpoint. The [profile](../performance/motion-cost-plan.md) measured an earlier revision. Keep [the original plan](https://github.com/samchon/automovie/blob/6e5eef9ea8/.wiki/optimization/plan.md) for its experiment history. This page sets the order for the next development batch.

## Decision

Resolve the contact goal first. Prepare the few event poses and curve coefficients that determine the action. Read the result at the requested time. This works directly when event timing, reference motion and the allowed path determine a feasible pose. Two endpoints alone leave the approach direction, elbow or knee branch, speed and clearance undetermined.

[Run 49112399601](https://github.com/samchon/automovie/actions/runs/49112399601) used head `b8e97626e7` and merge `de441078d0`. Of 396 completed takes, 387 spent more time preparing than sampling all frames. The [engine breakdown](../performance/engine-cost-plan.md) totals 1,664.16 s preparing and 73.26 s sampling. The [support probes](rebaseline.md) found repeated whole-body solves during preparation. They found no such solves in the sampled playback of two mat actions. These measurements justify attacking preparation first. They cannot establish a single cause for all slow takes or an unbounded recursion.

## Prepare the action

1. Name the owner, time and frame of each required event. For a high kick, read the other actor's prepared head frame at impact, apply the intended contact offset and solve for the striking foot using its local contact point. Preserve any free rotation. When both participants determine the event, choose one shared frame and time, then place both against it. If either cannot reach it, solve those coupled constraints together or report the conflicting reach. Never make two live pose readers request one another to discover the event.
2. Check the entry and the goal before fitting the interior. Separate required contact, support area and normal from optional swing guides. Check reach, allowed angles, occupied hands, initial overlap and attainable duration. Record the failing point and direction in the same frame. A change of impact time invalidates the target read at the old time. A change to a prop or an upstream pose invalidates dependent goals.
3. Choose the intermediate events that change the path. A kick needs loading, lift, impact and recovery. A step needs release, clearance, first bearing and transfer. An event can change support or velocity without changing curvature. Compute two-link poses from the target and bend plane where the chain allows it, as in [ozz IKTwoBoneJob](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc). Preserve the preceding bend branch and test the posed body.
4. Prepare each span once. For endpoints at rest with zero acceleration use normalized time `u = (t - start) / duration` and displacement share `u³(10 - 15u + 6u²)`. For a moving impact or pass-through, prescribe compatible tangents. During a hold on a moving object, keep the local offset and follow its prepared frame. Reuse a world pose only for a stationary hold with unchanged inputs. Check extrema, spans between keys and both sides of every join.
5. Collect all failed intervals before editing. Repair the affected spans and any joins whose derivatives change together. Use the general solver for unresolved simultaneous constraints. Retain the validated fallback and exact admission checks. If the original input is impossible, preserve the supported prefix and report the cause. See [solver scope](solve-structure.md) and [stagnation limits](fail-fast.md).

## What a direct solution requires

For an impact at a known second T with a prescribed foot orientation R, let H(T) be the head transform, p the head-local contact point and q the point on the striking foot in ankle coordinates. The ankle goal is `H(T) · p − R · q`. Evaluate H(T) once per unchanged impact. The ankle can then be placed by two-link geometry if the hip, segment lengths and bend plane permit it. Recompute the reach bound if rotation or hip position is free.

A positive-duration interval with endpoint positions A and B and endpoint velocities V and W determines a cubic. Store `a = A`, `b = duration · V`, `c = 3(B − A) − 2b − duration · W` and `d = 2(A − B) + b + duration · W`. Evaluate `a + u(b + u(c + u · d))` for the requested normalized time. Treat zero-duration events as boundaries. This construction satisfies the specified endpoint values and rates. Check intermediate clearance and speed separately.

When impact time is unknown, the target moves in response to contact, or the path must clear obstacles, identify the remaining unknowns and solve only for them. Record objective evaluations and the reason each search ends. Preparing N distinct event poses still requires work proportional to at least N.

## Cost of a time query

A reader asked for second 3 can evaluate a prepared polynomial without sampling seconds 0, 1 or 2. For one fixed-degree channel in a known span this takes constant work. [Segment selection](../../packages/engine/src/internal/keyframes/keyframeSearch/prepareSegment.ts) checks nearby spans with a caller hint and uses binary search on a miss. Arbitrary seeks among K irregular keys can cost O(log K). Total work also scales with requested channels, active chains and dependent transforms. The [reader](../../packages/engine/src/internal/keyframes/motion-sampling/prepareReadMotion.ts) preserves exact authored keys.

For an actual history-dependent response, identify the state and its active interval. Compare direct evaluation where possible, integration from a saved state and a prepared track. Include build cost, memory, backward seeks and independent readers. [Soft-body sampling](../../packages/engine/src/internal/soft-body-solver/prepareSampleSoftBody.ts) is an example of a step-indexed API. Establish that a production path calls it before assigning film cost.

## Scope of one development round

| Order | Shared cause and implementation | Evidence required |
| --- | --- | --- |
| 1 | Bind target, event time and immutable inputs once per dependency set. Resolve repeated support keys and provisional versus final placement first. | Count unique goal sets, placement callbacks, repeated fits and invalidations in mat-work, side plank, push-ups, inchworm, paired touch and a moving target. |
| 2 | Fit a direct path through admitted events. Restrict repair to the violating span. Check that a released hand or foot starts the next action clear. | Compare full and partial plans, refusal reasons, actual poses at joins, support slip, contact normal, velocity and clearance. Include retiming, reversed seeks, changed partners and cuts. |
| 3 | Profile residual solver cost. Compare recovery probes, active columns, trust retries and factorization reuse only where time remains material. | Match the cold reference on feasible, infeasible and near-limit input. Show retained accuracy and reduced total preparation time. |
| 4 | Measure engine, render, host and delivery costs on the same workload. Keep independent fields in the [remaining work inventory](remaining.md). | Separate setup, binding, sample, drawing, transfer, packaging and test overhead. Report whole-take change and memory alongside local gains. |

Complete the investigation across owners first. Group changes by cause with their consumers, then verify the integrated batch under the [workflow](../../.agents/skills/development/workflow.md). Repeat the [measurement protocol](remaining.md#measurement-order) on matched revisions. Preserve all original assertions and include fast refusals, slow successes, timeouts and missing cases. One batch is a development strategy. Completion depends on the resulting evidence.
