# src/templates/locomotion/floor/AutoMovieMotionKneel.ts#AutoMovieMotionKneel.crouch

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

For a custom depth, `src/internal/whole-body/kneelWays.ts` now binds `@Passage/knee` once for both knees and `@Passage/lean` separately for the chest. The held pose reuses both declarations. `limbsBent` and `bendsOf` carry the angles to coordinate goals, and `stanceOf` sends the lean through `trunkAt`. The literal 60° and 30° case cannot detect a second draw at `kept`. Motions needs a varied depth held without a new draw and a second act with independent values.

The original world height of a standing pose can conflict with a deck that rises before the return. `goes` now passes one `@Passage/ground` through `sharedFrame` and reuses `@Passage/begin` for every start. In `src/internal/whole-body/standsOn.ts`, `supported` carries the original hip and chest references from the deck held at the stand to its live frame. The toe and heel marks already use the live deck. Palm goals retain their thigh references. The lifting case ends low, so it cannot establish the standing height after a rise. Motions needs a complete return on that deck, including a scattered deck offset.

`AutoMovieMotionKneel.crouch` passes the chosen depth or the authored knee, lean and heel setting through `src/internal/whole-body/kneelWays.ts`. The private `goes` calls `stanceOf` at `still` and `beatsOf` for the remaining poses. `Passage.course` orders `lowest` after `still`, omits `kept` for literal zero hold and omits `stood` for a null rise. A table or draw that resolves to zero still names a beat. The compiler resolves that preference through `comes` with `exactZero`.

Each toe pad keeps its original ground-relative x and z with zero height throughout. Flat heels do the same. Otherwise the heels release at `still` and return only on a rise, setting out from `lowest` or `kept`. The support measure spans the whole staging from `begin` unless the course is cut. The braced pose names the two palms in opposing thigh frames and leaves their reach to the compiler.

`AutoMovieMotionKneel.test.ts` reads beats, seconds, bearing parts, the palms, `ground` supports and a crouch with its own angles. `AutoMovieMotionKneel.bodies.test.ts` plays `crouch` and a lifting deck, and `AutoMovieMotionKneel.manner.test.ts` varies its three durations through `checkVaried` (both seeds, fresh replay, two table rows).

Earlier CI ran 14 cases in the three cited Motions test files. 13 passed and 1 failed. The kneeling sequence failed. Both crouch manner cases and the crouch body cases passed.

`AutoMovieMotionKneel.bodies.test.ts` now measures the chest against a 30° forward rotation and each knee against a 60° bend within 0.5° at 0.7 and 1 s. It also checks the ordered moving joins and the terminal stand. This case previously passed. Motions still needs the full suite.

The two moving-deck runs retain the distinct authored stops `0.9` and `0.3 + 0.6`. `AutoMovieMotionKneel.bodies.test.ts` now checks the deck from both sides of each stop and the rider’s rates and contacts at `still` and `lowest`. The Kneel results reported in earlier CI do not prove this motion.

The varied deck case now checks the trunk, heels and toe pads through `still`, `lowest`, `kept` and `stood`. The edge case remains a separate control for the two unsupported left contacts. Neither the deck motion nor the negative control has a corresponding passing run here.

The unbraced crouch supplied the forward arm pose but `beatsOf.ts` passed only the stance to the course. A motion with both arms hanging straight down could satisfy all the emitted low goals. `goes` now appends `armBends` after the leg bends only for unbraced poses. At `lowest` and any `kept` the shoulder swings 35° and the elbow bends 5°. At `stood` the shoulder returns to zero. Motions still needs independent joint and palm observations on both sides of those beats.

In `AutoMovieMotionKneel.manner.test.ts`, the cut between `still` and `lowest` checks the descending hips. The other crouch must still stay low and rise over the original foot supports.

For the moving deck, compare the final heel and toe positions in deck axes within 0.5% of foot length and full trunk rotation within 0.5° of the reference pose. Check the foot length itself within 0.5% of its rest value. Contact height, event order, both rates at the cut and the edge findings need separate checks. The changed declarations and `transitionActs.ts` have no same-revision run or independent review.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionKneel.ts#AutoMovieMotionKneel.kneel

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`kneelWays` now binds the authored two-knee lean under `@Passage/lean`. `stanceOf` gives it to `trunkAt`, `limbsBent` uses it on the upright thighs, and `armBends` uses it for the unbraced shoulders. A one-knee settle stays upright. On the heels, the folded knees replace upright thigh bends. The lean must remain consistent through `kept` and both transfers even while each `follows` duration retains its own occurrence. The existing timing and literal lean cases do not demonstrate that identity.

Previously the knees followed `ground` while the initial footprints stayed in world space. `goes` now shares the ground inputs as `@Passage/ground` and uses the named `begin` for every supplied start. `src/internal/whole-body/kneelWays.ts` supplies the same support to `standsOn` for the planted feet and the passing soles. `standsOn` declares `carried` from the ground at the stand to the live ground. `stanceOf` and `beatsOf` use that support for the original hip and chest targets. The mass still refers to the supporting sites and each braced palm to its thigh.

With one knee and no rise, the balance interval used to end at `settled` or `kept` while the knee stayed down. It now remains open with the contact. A rise still ends balance at departure, and the two-knee transfer still uses `shifts`. The floor support case checks the contact list at `end`. It cannot establish a later balance observation or a moving ground transfer. Motions still needs both.

Composes a `Passage.course` of a step back, the first and optional second knee, settling, rest and rise with passing support. The author supplies the ground, initial stand duration, lean, bracing, rise and weight-transfer times. `SHIFTS` is data a caller may pass for `load`, `follows` and `rest`.

In `src/internal/whole-body/kneelWays.ts`, the two copies of the half-step preference let `out` and `back` draw independently. The same defect affected `returns` and `home`. Even two equal preferences could yield unequal halves under retiming. Motions must declare each full duration once and reference its midpoint. The unbraced poses also lost their shoulder and elbow angles on the way through `beatsOf.ts`.

`beatsOf.ts` now forwards the optional duration origin to `Passage.course`. The `back` preference starts at `load`, and `home` starts at `up` only when rising. The two `between` references place `out` and `returns` halfway through their respective intervals. Each direction remains a separate occurrence. `sets` controls the approach independently. A changed `step` must move the passing pose and the later contacts together without altering the preceding load.

At `load` the stepping foot leaves its original hold. Its toes return at `back` and the knee meets `ground` at `down`. A single kneel leaves the other foot in place. Otherwise `shifts`, `passes` and `second` move the weight to the first knee before the other knee takes support. The heels option folds both knees at `settled`. A literal zero hold makes `settled` the departure instead of `kept`. A rise from both knees releases the second knee at `shiftsUp`, passes through `passesUp` and restores the other foot at `plants`. The first toes release at `up` and both feet bear from `home` through `rest`. Without a rise the kneeling contacts remain open.

`goes` adds `armBends` to the unbraced positions in side order. Bracing instead puts the palm on the standing thigh for one knee or both palms on their thighs for two. `limbsOf` expresses the passing heights and backward distance as rig lengths. `standsOn` names the support frames and mass shares. The compiler places the body and resolves the knee contact against the ground.

`AutoMovieMotionKneel.test.ts` reads knee and foot order, stated `still`, `load`, `follows` and `rest`, slower-step propagation and lean, and `floorSupports.test.ts` reads the passing support. `AutoMovieMotionKneel.bodies.test.ts` plays `kneel`, and `AutoMovieMotionFloor.manner.test.ts` varies the hold on one knee.

Earlier CI ran 25 cases in the four cited Motions test files. 21 passed, 2 failed and 2 did not finish. The kneeling sequence and stool transfer failed. The one-knee rest and floor pauses under a manner reached the 240 s step limit. The newer local declarations do not verify these plays. The kneeling sequence had both support and acceleration errors.

`AutoMovieMotionKneel.bodies.test.ts` now plays the changed shift times from the declaration case and checks the named transitions from the first load to the return home, including the transfers between knees. Earlier CI failed the knee sequence. Motions and Kinematics still need to verify the played supports and one-sided rates through both transfers and pass the full suite.

`AutoMovieMotionFloor.manner.test.ts` now checks the ordered down, settled and kept events and both one-sided rates for the kneeling body. The reported Kneel failures in earlier CI leave the full transfer and rise unresolved.

The `kneel` row in `internal/test/matrix/MATRIX_ACTS.ts` requests both knees, a brace and a rise led from the left. Its 0.3 s hold is followed by a transfer, so reaching the held pose cannot establish the return.

`AutoMovieMotionFloor.manner.test.ts` interrupts the knee’s travel from `load` to `out`. The other kneel must still reach the ground and hold the stated support.

Motions still needs playback of both midpoints with occurrence draws, a retimed step and an alternate rig in `kneelCases.ts`. Compare knee and palm locations in the ground and thigh frames within 0.5% of the corresponding leg and arm spans, full segment rotations within 0.5° and span changes within 0.5% of their rest lengths. Check support, one-sided rates and event times independently. No same-revision suite or independent review establishes these outcomes.

- satisfied: false
