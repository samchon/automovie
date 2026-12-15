# Widened grasp search

This extends [grasp selection and prop handoffs](grasp.md) for
[#5159](https://github.com/samchon/automovie/pull/5159). The fixed wrist
search belongs to `packages/motions/src/internal/body-kinematics`.
`grasp/prepareHumanGripChoice.ts` owns the preference between families and
`pickup/preparePickUpSearch.ts` owns stance admission.

## What took CPU time

The [website job at 83e98ebbdf](https://github.com/samchon/automovie/actions/runs/49460209138/job/152255114480)
printed two watchdog profiles before cancellation. Each covers a late
20-second window. [The sampler](https://github.com/samchon/automovie/blob/83e98ebbdf/website/build/bakeTakeProfile.ts)
counts an inclusive frame once per sample even when it recurs on the stack.

| Scene | Samples | Inclusive `searchOrdered` | Largest self samples |
| --- | ---: | ---: | --- |
| sled-and-carry | 15,062 | 82.2% | GC 17.8%, distal twist projection 10.8%, hinged rotation error 9.8% |
| workshop | 14,780 | 82.3% | GC 17.7%, joint projection 10.4%, hinged rotation error 9.2% |

Both stacks reach the widened search from pickup through grip planning and
affordance preparation. The sled stack includes a pace attempt. The workshop
stack includes segment preparation during settling. These are local windows
inside larger retries. Inclusive shares overlap with limb solving and cannot
be added to the self samples or interpreted as expected savings.

The [motion profile at bb709b98b4](https://github.com/samchon/automovie/actions/runs/49462658798)
recorded merge revision `a45534a950` in artifact `16843656884`. In seed
order 0 through 3 the sled takes timed out at 120 s, refused at 115.91 s,
refused at 92.75 s and timed out at 120 s. The workshop takes refused at
94.64, 101.60, 100.76 and 66.49 s. Those are wall times through refusal or
timeout. Neither profile separates the frequency of a required use, a
carried course or a failed closure. Keep the same take IDs and seeds for
the next comparison and separate completed runs from truncated runs.

## Spend a solve only on a possible winner

The [incremental distance ordering of Hjaltason and Samet](https://www.cs.ucr.edu/~vagelis/classes/FIU-CLASSES/COP6727/publications/samet_incnear2.pdf)
orders unresolved and exact items together. Here the preference in
millimetres is a lower bound because the initial wrist error is nonnegative.
`rankFixedGrasps` starts each material wrist under its preference. When it
leads, the planner checks admission if needed and fits it once. The exact
floor is preference plus initial miss. Reinsert it at that floor with its
original ordinal. An exact minimum can now be consumed in precisely the
stable floor order of the eager search. A sorted array keeps the small
families local. Each insertion can shift a linear number of indices. A
fully explored family can pay quadratic index movement and save no solves.

The final cost adds preference to the largest miss across the grasp and its
keys. Once an incumbent holds every requirement, a lower bound equal to its
cost already loses because an earlier equal winner stays selected. Until
then a more expensive wrist can still hold the task or improve the nearest
refusal. Only the two internal maximum-based measures opt into a per-key
bound. A key above tolerance eliminates a candidate if a held incumbent
exists or the key already matches or exceeds the incumbent refusal. A
future key cannot lower that maximum. Custom public measures keep their
full reduction. If admission rejects every placement, rank the unrestricted
family as before.

## Carry the failed prefix into the fallback

[Bohlin and Kavraki](https://www.cs.rice.edu/CS/Robotics/papers/bohlin2000lazy-prm-icra.pdf)
defer expensive validity checks until a path needs them.
[Dellin and Srinivasa](https://personalrobotics.cs.washington.edu/publications/dellin2016lazysp.pdf)
separate a bound on a path from its fully evaluated cost. The local
[OMPL LazyPRM implementation](https://github.com/ompl/ompl/blob/8aac764d8497befd46c85908a9708999807b2926/src/ompl/geometric/planners/prm/src/LazyPRM.cpp#L503-L560)
checks states and then motions on the candidate path. Our carry uses two
different objectives, so a failed nearest pass must preserve the candidate
for cost ranking.

1. Try the shoulder-facing reachable wrists, remaining reachable wrists and
   remaining family in that order. Sort each tier by absolute turn plus
   absolute tilt, preserving authored order at ties. The annulus determines
   priority only. An earlier failed tier cannot supply a newly admissible
   wrist by repeating its checks.
2. Check closure and the initial fit. Stop a course at its first raw miss
   strictly above the unchanged tolerance. Retain its iterator, arm
   reference, readings, maximum miss and departure in the query. The first
   complete accepted course wins regardless of cost.
3. If none holds, visit closed candidates in stable initial-floor order over
   the original family. A suspended prefix whose cost can still win resumes
   at its next key. Drop a beaten tail. Complete the winner's digits once.
   If none closed, use the unrestricted family.

Each suspended candidate retains the keys read up to the first failure and
one continuation until the query returns. No continuation crosses a new
stroke or posture. Pickup closure reuses a boolean per immutable wrist for
one hand and set of colliders. Shoulder reach and fingertip height still
belong to stance admission. General goal callbacks still run immediately
before fitting and can reuse a mutable wrist.

The local [MoveIt Cartesian interpolator](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/cartesian_interpolator.cpp#L63-L108)
checks interpolated midpoints against forward kinematics. Here a blended
wrist gives no bound on hand error, collision or the selected elbow branch
at a demanded key. Keep the exact solver and its original reference for
every surviving key. Neighbouring turns never seed each other.

## Verification scope

`prepareHumanGraspSearch.test.ts` counts stroke starts, resumed tails,
closure attempts and wrist reads. Cases cover equal floors with a reversed
probe order, distinct placements sharing a wrist, a failed prefix winning
the fallback, no admitted placement, a changed stroke, an unread expensive
wrist, nearest refusal and an arbitrary last-key measure. Run this suite
with pickup and grip selection checks after the implementation batch.
Compare the sled and workshop stacks and take outcomes on the next CI
run. Check grip choice, all winner readings and digit completion before
attributing a speedup. Integrated timing, playback and visual parity remain
unverified.
