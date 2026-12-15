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

The [later website job at bb709b98b4](https://github.com/samchon/automovie/actions/runs/49462658983/job/152263416997)
also separates two phases. The 120-second sled gallery window reported
80.9% inclusive in pickup expansion. In four 300-second scene windows the
dominant stack instead reached `prepareHumanLimbTrackResult` through
`refinePushGrip` at 78.3% to 83.5%. The workshop gallery window reached
segment settling. Those windows describe different progress through each
take. A longer time to a later refusal alone cannot establish a slowdown
in the grasp search.

## Where the planner can repeat work

The 1,093 rows of artifact `16843656884` describe whole takes. These
overlapping groups count rows whose authored motion list contains the name.
A take can stop before reaching that action. The artifact records no
per-action call counts.

| Motion | Measured | Slow | Refused | Timeout |
| --- | ---: | ---: | ---: | ---: |
| `pickUp` | 65 | 9 | 144 | 2 |
| `carryHang` | 4 | 0 | 6 | 2 |
| `pushPull` | 8 | 0 | 6 | 2 |

Sled take 1 first reported a 5.1-degree left handle error. Take 2 first
reported an arm crossing on pickup. Workshop takes 0 and 3 reported
displayed handle errors of 5.1 and 5.2 mm. Take 2 missed reach by 22.7 mm
and take 1 reported a tool approach. All four 300-second sled samples
included the settlement call through `prepareAgain` to `prepareCustodyPush`
and `refinePushGrip`. The inclusive fit shares were 82.0%, 83.5%, 81.5%
and 78.3% in log order. A stack sample cannot distinguish first fits
from inserted keys or free roll from locked roll.

The following bounds apply **per invocation** before the next pace or
settlement pass. Each pass may change the entry, timing and live inputs.

* `preparePickUp` can check a stationary capsule before direct acquisition.
  A reach-only refusal or a failed approach clearance can request one
  replacement. A sphere qualifies only on retry. A capsule qualifies on
  the initial pass and on obstruction. Moving pickup instead takes the
  interception frame through `planMovingPickUpGrasp`.
* `planPickUpGrasp` can try one second stance search at a width 6 mm larger
  if digit seating fails. Inside one `pickUpStance` the standing stationary
  route can probe entry, one material lowering, two wrist lowerings, a
  turn and a step. A failed lift can add one step per previously untried
  source turn and tilt pair. Each posture has one initial ranking and at
  most one expansion to 12 turns by 9 tilts for unmet demand. Tool use
  starts with the wide family.
* The direct grip route enters `planGrip` and `prepareAffordance`.
  After a failed receipt or carry, a moved base can trigger one new
  affordance ranking for a taking hand without a tool or another holder.
  Each ranking permits one capsule correction. Thus there are at most
  four grip choices from those two call sites. Box acquisition supplies
  up to two pinch frames independently. The displayed base and its
  associated warnings belong to the selected alternative.
* `pushPull` and `carrierPush` enter `AutoMovieMotionHumanCustody.push`.
  One handle selects one opening grip. A cylindrical handle whose free
  solve fails only on reach can request one locked solve. With one
  interior refit per solve, the upper bound is four track preparations
  per handle. This counts neither the keys within a track nor the
  independent later settlement passes.

## Spend a solve only on a possible winner

The [incremental distance ordering of Hjaltason and Samet](https://www.cs.ucr.edu/~vagelis/classes/FIU-CLASSES/COP6727/publications/samet_incnear2.pdf)
orders unresolved and exact items together. Here the preference in
millimetres is a lower bound because the initial wrist error is nonnegative.
`rankFixedGrasps` starts each material wrist under its preference. When it
leads, the planner checks admission if needed and fits it once. The exact
floor is preference plus initial miss. Raise its key to that floor with its
original ordinal. An exact minimum can now be consumed in precisely the
stable floor order of the eager search.

The sorted array in `bf85f6f1d0` could shift a linear number of indices for
each refined goal. The replacement uses [Floyd's bottom-up heap, Algorithm
245](https://bitsavers.trailing-edge.com/pdf/acm/collected_algorithms_from_acm/Collected_Algorithms_from_ACM_Volume_2_Algorithms_221-492_1980.pdf#page=37).
The local [OMPL binary heap](https://github.com/ompl/ompl/blob/8aac764d8497befd46c85908a9708999807b2926/src/ompl/datastructures/BinaryHeap.h#L248-L299)
illustrates heap construction and removal. Here only the minimum can change
and its cost can only rise, so each repair descends a single path. The
ordering key is the pair of current cost and original ordinal, including
when a lower bound ties an exact floor.

For n placements the bottom-up build costs O(n). Each index can receive
one exact key and leave the heap once. This bounds the work after building
by 2n downward repairs of at most floor(log2 n) levels each. If every
admission fails, the first pass only removes n rejected indices. Its
unrestricted retry builds once and performs at most 2n repairs. Even when
every requirement also fails, the combined ordering work is O(n log n)
with O(n) storage. The planner can still need every arm fit and stroke.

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
stroke or posture. General goal callbacks still run immediately
before fitting. The search copies both the point and quaternion components
before the callback can overwrite its scratch wrist. A later key and the
returned goal therefore describe the same frame as the winning pose. Fixed
material goals keep their identities for fit reuse.

The local [MoveIt Cartesian interpolator](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/cartesian_interpolator.cpp#L63-L108)
checks interpolated midpoints against forward kinematics. Here a blended
wrist gives no bound on hand error, collision or the selected elbow branch
at a demanded key. Keep the exact solver and its original reference for
every surviving key. Neighbouring turns never seed each other.

## Reuse within a pickup or presentation

The [MoveIt attached body](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/attached_body.cpp#L105-L117)
keeps geometry in the parent frame and updates world transforms as the
link moves. [RobotState](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/robot_state.cpp#L775-L810)
updates dependent link transforms. The fixed inputs here have different
lifetimes, which restrict what the search can share.

| Lifetime | Reusable work | Work that remains live |
| --- | --- | --- |
| One pickup | Exact turn and tilt pairs, fingertip height against the entry floor, closure against the same colliders | Shoulder reach at each stance |
| One stance and elbow hint | Initial candidate fit, lift miss and departure for the same lift reader | Every new demand and use judgment |
| One presented tool and working point | Grip offsets, two-point deviation reader, contact limits, hanging bend | Each roll frame, fresh goal contacts, cold arm solve and judgment |

The narrower pickup list supplies the first occurrence of each exact angle
pair. Indexing those pairs once avoids scanning the earlier list for every
one of the 108 possible expanded wrists. A changed stance creates a new
candidate reader. Its lifted wrist depends on the requested point, displayed
grasp rotation and fixed displacement. The initial arm pose determines its
reference. Only the two scalar readings survive between rankings. A new
lift reader invalidates them even if the wrist is unchanged. The digit
closure test still checks every gap before admitting a grip. The boolean
path avoids building the wrist-local bar line that no ranking consumes.

When a tool or following action imposes a required measure, the search
already bypasses the shoulder tiers. It now skips their shoulder solve.
For ordinary carries a single point outside tolerance puts the wrist in
the last tier, so remaining reach checks can stop there. On a rigid bar,
if the first end fails closure or tolerance, the nearest search tries the
opposite end. Any held, closed opposite grip would win. If the failing
first end still wins, repeating the opposite search by cost cannot yield
a held, closed grip. When a strained but valid first end still calls for
a cost search of the opposite end, the reachable subset is ranked first.
Its winner retains its authored slot in the wider ranking. Every other
reachable wrist already lost to that winner on the same keys and tie
order. If none closed, adding an admitted wrist excludes the entire old
subset. If none of the new wrists closes either, the previous unrestricted
winner still dominates that subset. These shortcuts exclude custom courses.

Grip, wear and tool judges read only the hand frame. Their final world
bone read can use the arm and its ancestors. The posture solver retains
coupled limb goals, including support arms. Digit goals outside the arm
observation can be omitted for these keys. Arbitrary judges and custom
courses keep full bone reads. Roll evaluation still uses the original
seeds, refinement precision, rejection rules and order.

## Moving handles

The 300-second sled scene supplies a custom course without rigid rides.
It never enters the opposite-end strain retry. Each handle now supplies
its opening elbow to grip selection from the same body, side and posture
used to carry that elbow in the handle frame. The free-roll solve and
the locked retry after a cylinder reach failure keep separate goals and
fitted keys. A locked solve cannot inherit a free-roll wrist.

Within one solve, retain the missed film times for both insertion and
the subsequent midpoint checks. Read the fitted track only when an
endpoint needs a seed. Keep the original sample order, warning stream
and limit of one interior refit. The existing endpoint reuse already
avoids refitting accepted stops. These changes save preparation work.
The inclusive stack time does not establish a reduction in IK cost.

## Fixed work and live inputs

[OMPL RRTstar](https://github.com/ompl/ompl/blob/8aac764d8497befd46c85908a9708999807b2926/src/ompl/geometric/planners/rrt/src/RRTstar.cpp#L325-L365)
orders indices before expensive validation. The carry pass here orders
the same absolute angular distances as before, preserving original
indices at ties. It immediately yields front candidates, then drains
the reachable and outside lists in their existing order. Exhausting a
family requires at most one tier decision per entry. The first held
front wrist can avoid every later tier decision. A custom course still
gets its complete reach screen before the first callback. Only fixed
targets defer constructing wrists. The ordinary goal callback keeps
its original order.

[GraspIt](https://github.com/graspit-simulator/graspit/blob/83a6d4c5e0ccbcda9fa59cea17afbe6f096df785/src/EGPlanner/energy/autoGraspQualityEnergy.cpp#L8-L19)
closes the actual hand before evaluating its contacts. A successful
screen here already computed all the closing joints and gaps. Pass
those values to the receiving affordance or push handle for the exact
winning wrist. The per-choice table retains one result or refusal per
screened frame until selection. The seven coordinates distinguish both
signs of zero, as do the turn and tilt keys for overlapping families.
The unchecked heel and unrestricted fallback still close directly.
Capsule calibration still closes against the nominal collider.

The pickup owns its expanded family across stance probes. A zero-degree
trunk turn keeps the exact posture object and wraps it in a new stance.
Reuse only the immediately preceding result of the same stationary
search without tool use or live demands. Keep the new stance readers.
The chosen wrist uses the shoulder test already prepared at that stance.
A changed posture still fits its own arm and lift. Fixed selections
finish omitted digit goals on the first full pose read. The wrist,
reference and all demanded key readings remain available immediately.
No cached fit crosses a new pickup, a new handle or a settlement pass.

## Pickup repair and glove passage

At `b8aba7fb0b` the [motion unit job](https://github.com/samchon/automovie/actions/runs/49477447984/job/152312394761)
reported a left forearm crossing the upper leg at 0.22873218321334313 s
while lifting the top die from a stack. The overlap beyond the skin
allowance was 7.508 mm. The failure came from the last repaired-span
verification. Its extra grid included knots and excursion flanks that the
earlier clearance loop had never visited. A separate failure exhausted
the candidates before reaching that verification.

The [profile](https://github.com/samchon/automovie/actions/runs/49477447920)
artifact `16850129711` recorded merge revision `d607256816`. The first
pickup approach diagnostic in each of 100 affected takes identified
50 playback or rate refusals, 36 exhausted candidate sets and 14
final probe collisions. All 100 composition digests and full diagnostic
strings matched artifact `16843656884` by take ID. Four sled takes hit the
120-second limit. These observations precede the repair below.

As in the MoveIt midpoint check above, inspect a changed span between
its keys. After the ordinary pickup sweep, take one snapshot of the
extra positive times strictly before closure. Merge them into the
ordered approach grid and reconsider the new sites. Retain the old
closure flank and all previously repaired anchors. A new fit still
checks the displayed arm rates and invalidates only changed intervals.
Further knots stay in the mandatory final verification. This bounds
the repair queue even if every correction introduces another midpoint.
The original held-wrist comparison, collision limit and post-composition
verification still apply. The 86 earlier refusals occur before this grid.

All 36 exhausted sets recorded both out-of-bounds and collision
rejections. Sixteen also had a reach rejection, one a speed rejection
and one a prior-key rejection. None reached the displayed rate rejection.
All 50 playback cases included collisions, 48 included curve speed
rejections, 34 prior keys, 30 reach and 25 bounds. These are overlapping
counts per take. The log combines local and wider attempts and does
not record successive projections or establish that a solution exists.

The two paths share a projection hazard. The extra refinement unit
after a Newton step can cross a thin feasible region and activate the
opposite constraint. In units of wrist refinement, a minimum of 4 and
a maximum of 4.4 produce consecutive full proposals of 5 and 3.25.
The same reversal occurs if the upper limit first appears in playback.
Use one [Ceres bisection](https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/internal/ceres/line_search.cc#L219-L224)
when the full proposal fails to decrease the maximum active excess.
Keep the midpoint only if it improves on both ends. This gives 4.125
in the example. An unchanged plateau retains the full proposal.
Carry the chosen score into the next round. Eight rounds cost at most
seven extra scores per projection, with no new seeds, submissions beyond
the existing cap or relaxed admission checks. A closed-gap regression
counts probes and verifies refusal. The number of affected real takes
and net runtime remain unknown until the next integrated run.

The patterned glove failed its joint-range check before the cloth
separation query could certify the interval. The old message did not
identify the joint. A failed interval bound alone cannot distinguish an
out-of-range endpoint from a conservative sweep. At the finest motion
interval, subdivide the unresolved joint's proof only. Every child must
pass the same interval bound. If either endpoint or an interior split
point fails projection, refuse immediately. Also refuse if no split is
representable or the budget of 64 extra splits per joint runs out.
This budget limits proof work and never authorizes acceptance. Report
the first unresolved bone and interval. The original motion keys,
cloth travel envelope, fingertip clearances and mesh queries are unchanged.

The [FCL conservative advancement traversal](https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/narrowphase/detail/traversal/distance/shape_conservative_advancement_traversal_node-inl.h#L75-L95)
also separates motion bounds from geometric separation. Here a smaller
joint proof never shortens the cloth's required clearance interval.
The new checks cover a single finite pickup promotion, retained final
probes, a certified two-sided subdivision, rejected point-only samples
and an invalid finger endpoint. Runtime confirmation remains pending.

## Repeated pickup checks and glove insertion angles

The pickup rate check keeps one failed interval index per repair grid.
An independent trial reads its own two secant endpoints or seven local
polynomial samples first. A passing interval still leaves all other
intervals to check. Like the ordered and boolean variants of
[OMPL's discrete motion validator](https://github.com/ompl/ompl/blob/8aac764d8497befd46c85908a9708999807b2926/src/ompl/base/src/DiscreteMotionValidator.cpp#L47-L137),
the diagnostic path stays chronological. The same applies to external
layers, live inputs, callback tracks and custom joint projections.
The grid belongs to one obstruction and is discarded on a wider retry.

The local pickup run at `5e47783098` passed 12 checks across
`preparePickUpExcursion.test.ts` and `preparePickUpClearance.test.ts`.
The two and seven read limits cover repeated rejection. The successful
path reads each distinct instant once per candidate. The separate
`scene:tray-service:3` run at `b71697c1a4` retained digest
`134e079344805722` at 24 fps and refused both pickups at preparation.
The left and right lower arms crossed the spine by 18.791 and 65.264 mm.
The placement observer recorded 15.499 s of 28.939 s, with the longest
pickup at 10.575 s. No playback timing exists for this refusal. The
[earlier CI run](https://github.com/samchon/automovie/actions/runs/49477447920)
ran on different hardware and code, so these timings cannot isolate a
speed change. The refusal counts do not isolate the cost of reader setup.

The first repair that reaches playback binds the ordered tracks before
and after the affected arm and the final posture projection. Each trial
binds its own changed limb curves. Replacing that arm leaves the window
and terminal rule intact. Switching to another interval invalidates the
split because the previous arm now belongs to the fixed steps. External
layers, input frames, work observers and custom projections keep the
ordinary reader and its error order. Ordinary reads own fresh postures.
Within a finite difference, all active constraints read the same private
probe. Bind it once and evaluate each distinct time once, distinguishing
signed zeros. Switching probes drops that cache. The test expects three
pose evaluations for five overlapping reads and a fresh evaluation after
a switch back.
Following the [Ceres evaluation callback tests](https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/internal/ceres/evaluation_callback_test.cc#L76-L155),
the regression counts two fixed joint bindings across two wrist curves
and compares interleaved samples against independent full evaluations.

For a prepared glove, up to eight insertion angles share the indexed
cloth and five directed seam caps. Bind cloth indices once per assignment
and each cap's indices on its first requested clear probe. A new topology
requires a new assignment. As in
[FCL's model replacement](https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/geometry/bvh/BVH_model-inl.h#L594-L621),
changed coordinates require new spatial bounds. Compare the original
clear shape component by component before using its five winding and
separation queries. Each cavity is needed only after a depth succeeds
and the angle reaches that digit. A stationary recording can share one
full surface. Moving cloth binds each interval's positions. After the
clear cue only a probe that cleared the cloth requests its own cap.
The snapshot owns those coordinates even if a later angle refills
the caller's buffer before the first probe. Every attempt retains its own joint ranges,
travel bounds, placement, query budget and located failures.

The [work-count tests](work-count-tests.md) separate index reads from
pose cost. A refused snapshot or an unused digit reads no cap indices.
The first probe of a triangular inlet reads three source indices.
Later probes across all poses read zero more. Interleaved
snapshots reverse which plane clears a known gap. Eight calls through
the assigned passage must read zero more cloth indices, while still
placing the hand eight times. A changed apex invalidates both the clear
cavity and the stationary passage.

The same eight insertion attempts share prepared finger writers. Bind
the three fitted arm joints for each angle, apply them before the fingers
and give each read its own joint table. At the clear cue the cuff and
stall checks consume the same displayed bone frames. A rejected angle
that never reaches passage certification binds no finger bounds.
Across eight certifications one fixed digit supplies its curve once for
the joint range check and once for swept travel. Only the joint's local
turn function survives between angles. Its world travel still depends
on the newly fitted arm.

Only joint tracks enter a named stall and the root stays still. The
travel bound can therefore share the wrist and upper chain across all
fingertips, following the parent-first reuse in
[ozz-animation](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/local_to_model_job.cc).
Each bone keeps its last interval within one angle. Its origin travels
by the parent's translation bound plus the parent's turn bound times
the rest lever. The local joint adds its turn only after that product.
The [FCL advancement rule](https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/narrowphase/detail/traversal/distance/shape_conservative_advancement_traversal_node-inl.h#L75-L95)
still includes the relative cloth motion. A linear 30-degree wrist
fixture checks a full turn bound of `sqrt(3) * pi / 6`, half the
translation bound on the middle half interval and one wrist setup
across two fingers.

### Rate projection and the tray refusal

At `8b52b7972f` the 26 pickup and glove files passed all 58 cases.
The selected Reach and Handling tests passed 4 of 4. At `b50d824191`
the same tray input refused at preparation in 28.665 s. Five placements
took 14.475 s, the longest pickup 10.084 s. The unchanged left and right
rejection counts included 480 and 22 playback rejections. The overlapping
test jobs and different revisions preclude attributing a speed change.

The rate checker consumes only shoulder, elbow and wrist triples. When
the world-space arm replaces all three, no subsequent track writes them
and there are no planted goals, evaluate the fixed parent chain once
per distinct grid time in the repair. Apply the usual projection to
the three written bones, preserving settled joints. Read the full pose
for contact tests, inactive windows, and any later arm overwrite. The
projected pose cannot satisfy a later collision read.

The velocity check uses the same degree-six interpolant. On the unit
interval each step in Horner evaluation is bounded by adding the next
absolute coefficient, from highest degree down. The rounded operations
are monotone, so a bound at or below the rate limit skips stationary
roots safely. A larger bound still takes the original exact peak path.
The baseline peak and excess returned to the solver keep their magnitudes.
The new regressions exercise a later wrist overwrite, shuffled arm reads,
coefficient visit counts and signed interior extrema.

### Direct excursion peaks

At `f1a17cf58c` all 48 pickup cases in 19 files passed. The tray still
refused after 29.110 s with the same full diagnostic as `b50d824191`.
The arm-only change did not establish an improvement. At `d33b8a2256`
Node 24.18.0's `Worker.startCpuProfile()` sampled the unmodified gallery
worker from job dispatch through the tray result. Among 19,740 samples,
80.12% included `pickUpCurveSpeed`, 79.90% included `polynomialUnitRoots`
and 78.24% included exact root enclosure. The speed constraint callback
accounted for 73.48%. These inclusive percentages overlap. The initial
schedule and the later `prepareAgain` pass both paid this cost.

The offset of a direct excursion alone determines its speed. Moving a
flank, shifting a wrist angle or changing swivel leaves its position
and twist polynomials unchanged. Retain only the last offset, bent curve
and scalar excess per independent channel. A repeated failure adds the
same bound. Reset both channels when moving to another projection.
Live input and custom projection paths retain the ordered callbacks.

For a scalar rate or squared norm, bound Horner's intermediates over
each nonnegative subinterval using the two endpoint multipliers and
the current signs. Apply the same square root to the absolute bounds
for vector speeds. A certified interval cannot raise the running peak
or exceed the supplied floor. After six splits an unresolved span uses
the original [Ruckig-style stationary-point solver](https://github.com/pantor/ruckig/blob/14c9814ff00e683daa3877028b422411d2264653/include/ruckig/roots.hpp)
including exact Sturm isolation. The subdivision limit controls work
before fallback and cannot admit an uncertain speed.

At `7f14ebb97a` the tray diagnostic matched the entire earlier refusal.
The profiled worker reported 16.715 s and 10,096 samples. Curve speed
still occupied 70.31% and exact enclosure 68.88%. Concurrent jobs
make this a workload observation, not an isolated speedup. The 21
pickup files passed 50 tests during this run. A lint-only return
statement change landed during testing.

Separate candidate curves can have identical normalized velocity
polynomials. Before isolating roots, index their complete ordered
coefficient tuples by round-tripping numeric text with a distinct
negative zero. The table belongs to one obstruction repair, including
its neighboring summits. Only exact scalar peaks enter it. An accepted
upper bound never substitutes for a peak in another comparison, and
the square root for vector speeds remains outside this table.

### Isolate stationary speeds on the binary64 grid

The 24 fps `tray-service:3` case kept digest `134e079344805722` in
[run 49477447920](https://github.com/samchon/automovie/actions/runs/49477447920)
artifact `16850129711` and [run 49507991481](https://github.com/samchon/automovie/actions/runs/49507991481)
artifact `16864066915`. Preparation refused after 13.492 and 21.329 s.
Both reported the left and right forearms crossing the spine by
18.791 and 65.264 mm. The second pickup changed from 5 to 8 collision
rejections and from 29 to 22 playback rejections. Comparing only the
first message would have missed this change.

At `0e4feb43fc`, the 22 pickup files passed 51 tests. A local worker
refused in 14.844 s. Exact enclosure accounted for 65.09% of 9,846
samples. Integer evaluation alone took 32.82% of self samples.

At `8289eaa166`, keep the Sturm count for the open interval. Once
it proves exactly one distinct root, the square-free part changes
sign exactly once inside. Continue by bisecting representable indices
using that sign. If the lower endpoint is a root, use its right-hand
sign. Read the original polynomial at the result to retain tangencies.
Nonidentity time grids keep the full fraction mapping and Sturm descent.

The bracketing idea follows Ruckig's `shrink_interval` above.
[libigl fef4d6da](https://github.com/libigl/libigl/blob/fef4d6da6a192c91eed6b269c3e9c420c495907a/include/igl/predicates/orient2d.cpp)
also separates a discrete sign decision from its numeric implementation.
Here the coefficients share a binary scale. Truncating each to 52
bits costs at most one binary64 epsilon in scaled units. On the unit
interval, Horner multiplication cannot amplify a previous absolute
error. Bound the two roundings per degree by four epsilons times
the term count and include conversion error. Every uncertain sign
still uses exact integers. A counting getter covers repeated and
interleaved certified probes and cancellation beyond binary64 range.
Other cases include a subnormal root, a tangent between endpoint
roots and two distinct roots on either side of one binary64 time.

The first 32 exact polynomial suites passed all 101 cases. The
worker refused in 9.758 s with the entire previous local diagnostic.
Of 6,025 samples, enclosure accounted for 47.09%, coefficient content
reduction for 22.01% and integer evaluation for 11.85%. Concurrent
jobs differed. No successful playback or real-time result follows
from these timings. All 51 pickup tests passed.

At `a2a1df583c`, reuse the motion fraction kernel's Lehmer GCD for
large coefficients and stop at the first coprime prefix. Pseudo-division
now writes a quotient only for an actual square-free division. The
Sturm recurrence consumes just the remainder. It still scales by
the positive magnitude of the leading coefficient on each elimination,
including when one elimination cancels several terms. Tests exercise
signed multi-limb coefficients, a skipped quotient degree and zero
reads of the tail after a coprime prefix.

All 104 exact polynomial tests passed. The first profile bundle failed
while a peer was writing the arm broadphase helper. With the helper
present (`4022b6f6eb` through `36a9c90a8e`), the worker refused after
7.778 s with the same complete diagnostic. Of 4,937 samples, enclosure
accounted for 38.10%, coefficient reduction 11.06% and exact evaluation
13.73%. The concurrent arm changes preclude attribution to GCD alone.
The 22 pickup files passed 51 cases again.

The right endpoint always belongs to the cut set. Test its normalized
Horner sign before constructing a derivative tree. If its uncertainty
requires exact isolation, every floating cut in that tree would be
discarded. Otherwise reuse the endpoint value and stop at the first
uncertain interior cut. A counted constant coefficient covers the
endpoint case with a simple, double and triple root. For a binary64
probe with denominator two to the power k, multiply each coefficient
by the successive denominator powers using integer shifts by k, 2k
and so on. Keep the general recurrence for non-dyadic fractions.

## Verification scope

The fixed-target tests count wrist construction, reach classifications,
digit closures and full pose reads. They compare the completed digit pose
against the immediate solver and the returned socket closure against an
independent close. The zero-turn regression changes the stance wrapper,
then the posture identity. It checks reuse only in the first case.

`rankCarriedGrip.test.ts` checks that two infeasible rigid ends never
trigger strain ranking. It reverses a tied entrant and incumbent, then
changes a custom course on its second read so a previous loser wins.
`refinePushGrip.test.ts` counts both inserted contact keys and limb
fits for a passing path and an unreachable midpoint.

`prepareHumanGraspSearch.test.ts` counts stroke starts, resumed tails,
closure attempts and wrist reads. Cases cover equal floors with a reversed
probe order, distinct placements sharing a wrist, a failed prefix winning
the fallback, no admitted placement, a changed stroke, an unread expensive
wrist, nearest refusal and an arbitrary last-key measure. A 108-entry
all-refused case checks the admission count and complete stable order
with three shared fits. A mutable callback overwrites both nested objects
and checks the returned frame, downstream key and displayed hand.
Two rankings reuse one lift while executing two demand judges. A changed
lift and a fresh stance each require another lift. Additional tests count
prior-pair reads, wrist-local axis reads and tool-tip reads, and compare
the two-point judgment after a known translation. Run these suites
with pickup and grip selection checks after the implementation batch.
Compare the sled and workshop stacks and take outcomes on the next CI
run. Check grip choice, all winner readings and digit completion before
attributing a speedup. Integrated timing, playback and visual parity remain
unverified.
