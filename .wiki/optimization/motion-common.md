# Grasp, pickup and release in #5159

## Failure boundaries

The [website run](https://github.com/samchon/automovie/actions/runs/49408271547/job/152076251173)
and [motion profile](https://github.com/samchon/automovie/actions/runs/49408271605/artifacts/16816383758)
belong to the investigation at `f796e7be90`. The profile identifies its own
revision as `b51e8f891e6d`. Use those records to locate failures. They cannot
measure the effect of this change.

- In all four dinner variants, the first pickup failed before the plate could
  be passed. A free hand then supplied an arbitrary wrist-to-plate transform.
  Check the named hand's custody before building either placement path. Keep
  the measured offset after a valid transfer. The recipient's independent
  reach remains unknown until a valid pass exists.
- The seated shoulder can pass a nearby target before maximum lean. Check
  upright first. If both endpoints miss, minimize distance along the forward
  arc, then bisect toward the earliest reachable pose on that interval.
  Preserve the directional seated envelope and angular resolution. The
  bounded minimum assumes one closest approach on that arc.
- The wardrobe handoff reported an upper arm crossing the spine by 10 mm at
  the next action's start. Check the displayed direct pickup at approach,
  closure, lift and final outgoing samples. Try a strain-selected elbow with
  the same grip and timing before physical recalibration. Check the new arm
  again. Discrete samples cannot certify the entire intervening trajectory.
  The incoming footwear posture and calibrated path retain their own checks.
- The laundry bearing missed the five-degree attitude bound at 0.55 and
  0.75 seconds. Two collinear tool points cannot detect spin about their
  shared axis. For a fixed receiving site, rank by the largest fraction of
  the point and attitude limits used. Driven tools retain their own freedom.
  If the actual placement fails its attitude check after walking, pin arrival
  and release wrists and recheck the displayed bearing at both keys.
- The luggage miss at 0.561 seconds does not identify which carried point
  failed. For free headings, try the best wrist first. After a reach failure,
  screen the remaining reachable headings against both wrist and transformed
  prop position. Rebuild travel and the release clock for each survivor.
  Keep authored directions, aperture routes and carrier placements unchanged.
- On socket grips, test the socket after phalanx clearance and again on
  the selected closing wrist. Keep digit closure mandatory. A grasp reranked
  on a moved shoulder uses the same underlying base for fitting and receipt.

## Work and references

Within one target, reuse identical turn and tilt frames when widening the
search. Reuse an arm fit only under the same posture and bend. Keep demand
judgments local to each ranking. Compute the working point once for along-line
use and its wrist-local pivot once per grasp. Retain evaluated roll keys until
the winning roll is selected. The temporary storage trades memory for fewer
repeated fits and frame constructions. Free-heading retries can cost extra
trajectory solves on failure.

Local references under `D:/github/contributions` informed these decisions.

| Source | Application |
| --- | --- |
| Drake `a09e1934c7ef`, InverseKinematics position and orientation constraints | Constrain translation and rotation independently. |
| MoveIt 2 `5399d2990c18`, AttachedBody | Carry the rigid offset through a wrist rotation. |
| ozz-animation `744eb9d99f60`, IKTwoBoneJob | Evaluate reach from the current joint positions. |
| MuJoCo `da8449a12f4c`, mj_forwardSkip | Share only work whose upstream inputs are unchanged. |

## Batch verification still required

Run the ownership, seated reach, axial spin and placement reuse regressions.
Check successful transfers, both frozen contacts after walking, cart socket
closure, the outgoing and incoming footwear poses, and all dinner and luggage
variants. Check reverse sampling, rejection diagnostics, and the full unit
and gallery runs. Compare pickup work with the existing profile. Pickup
appearing in a slow scene does not establish its exclusive cost. Recovery,
workshop timeout, and speed remain unverified.
