# src/templates/locomotion/walking/AutoMovieMotionLegs.ts#AutoMovieMotionLegs.go

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A scattered trunk previously supplied separate draws to the path, cycle shift and footholds. `src/internal/statement/sharedFrame.ts` now binds the trunk as `@Legs/trunk`, retaining a caller’s own name. The path observes the live trunk relative to its initial frame. Each foothold uses the starting axes. `sharedNumber` leaves literal operands intact and binds each varying phase by foot name. The same phase feeds the cycle member, first departure, midpoint of support and maximum phase.

`@Legs/duty` supplies both the first contact share and the middle of the stand, including its continuation after the final pass. `@Legs/leaves` limits each initial stand. The cycle reader resolves each member phase once within the half-open range from zero to one before expanding support intervals. The literal, tied and late-first cases do not establish the new phase input. Motions still needs a varied stagger that changes which foot finishes last, including an invalid phase finding and a second occurrence.

Binding lift at the enclosing group forced every foot in every pass to take the same occurrence draw. `go` now supplies `sharedNumber("@Passage/lift", height, true)` to both clearance edges. The labelled cycle in `Passage.steps` gives each member a separate value per pass under `IAutoMovieNumberShared.pass`. In contrast, the phase must be available before any pass opens, and the last contact and its continuation use the same stride and duty. `AutoMovieMotionFrame.on`, `held`, `facing` and `beside` declare the references without reading the feet. The duty cases use a fixed lift. Motions still needs two feet over two passes with one paired clearance per contact and independently varying occurrences.

`go` passes the keyed trunk path as the `carrier` of `AutoMovieMotionPassage.steps` alongside the supplied feet in order. An empty order emits the empty cycle for the staging reader to diagnose. Otherwise the cycle takes equal period bounds. `passesOn` gives the same period to the named offsets from `begin`, scaled by the point share or the earlier of the departure limit and member phase. A variable period is bound once as `@Legs/period`. No offset depends on the first listed foot or on the internal pass names of `steps`.

`src/internal/whole-body/sized.ts` and `src/internal/statement/sum.ts` express each stand from one minus duty to the pass end. The target carries the original foot along the initial trunk axes by the stride scaled to the middle of that stand. `Passage.steps` starts the swing at the member’s pass edge, applies `lift` at both edges of contact and preserves the stand after the last pass. The initial hold lasts to the first swing unless `leaves` supplies an earlier limit through a declared minimum. `STANDS` fixes the contact point and bounds turns by 45°, 20° and 20°.

The trunk sinks by the quarter pass and stays low at the half pass and end. Its final shift uses the count plus a declared maximum phase. Its keyed attitude starts level relative to the held trunk with 4° tolerance and optional `near` distance. `end` aliases `way/steps/end`, which comes from the cycle edge. The compiler resolves the extrema, lengths, phases, support intervals and path.

`AutoMovieMotionLegs.test.ts` plays six legs with successive plants, `sinks`, `near`, `lift`, two `duty` values, foot order and trunk continuity, and reads that a varied period moves only its own cycle's trunk quarters and first departures, an empty gait, stands until the first swing or `leaves` and an even trunk.

`AutoMovieMotionLegs.test.ts:110-146` evaluates the declared quarter and departure references for 8 and 16 feet. Its late-first-member playback checks a 3 s end and a 0.24 m trunk advance within 0.02 m. Those two assertions do not check each foot's departure in playback.

`AutoMovieMotionAnimal.test.ts:236-281` reads the horse and foal declarations through `Legs.go`. After substituting a period of one second it checks the half-pass point and the 2.75-pass end. These are clock checks on declarations.

Earlier CI ran 32 cases in the three cited Motions test files. 29 passed and 3 failed. Both animal spins and the varied gait period in `AutoMovieMotionLocomotion.manner.test.ts` failed. The gait period case exceeded an acceleration limit. The two spin cases also lost support.

In an earlier run, both `go covers duty` cases passed. They verify the first full stand and both sides of the departure of every foot at duties 0.55 and 0.75. The two tripods depart at 2 and 3 s. The extended test compares the velocity at each shank tip against the one-sided slope of the foot path, including the contribution of the shank's rotation. An earlier focused Vitest run exited successfully. It returned no individual case log. Kinematics still needs to resolve the varied gait acceleration and both failed spins.

`AutoMovieMotionLocomotion.manner.test.ts` now checks the active sites at 0.125, 0.375, 0.625, 0.875 and 1.25 periods. The expected late tripod, six contacts, early tripod and two six-contact holds distinguish phase order from stride alone. It checks the handover to standing at the named end. The Locomotion failures reported in earlier CI leave this playback open.

`leggedWay.ts` supplies the animal’s id, a level frame carried by that body and an authored stride in scene metres. The independent tripod checks must be accompanied by playback with that trunk frame and the staged gait.

In `AutoMovieMotionLocomotion.manner.test.ts`, one twelfth of the 1½-period span is halfway through the first tripod’s quarter-period swing. The cut checks `foot0` in flight while the companion gait must still advance the full 0.15 m.

Previously the trunk path, cycle shift and footholds could draw different strides, and the trunk keys could draw different sink depths. `go` binds each varying input before scaling it. `@Legs/strideX` and `@Legs/strideZ` feed `point`, `placed` and the shift in `Passage.steps`. `@Legs/sinks` supplies the depth at the quarter, half and final keys. The initial depth remains zero.

The innermost `Legs` group is the `way` containing the steps. Its occurrence owns the three values across all passes. Equal input distributions on different axes keep distinct names. A separate occurrence of the enclosing act must draw independently. Motions must migrate the trunk path assertions in `AutoMovieMotionLegs.test.ts` and `AutoMovieMotionAnimal.test.ts` to `way/steps/way/carries` and retain the late-first and variable period controls. Motions still needs a seeded case comparing the stride at every plant with the trunk advance, all three sink depths and a second occurrence. The existing period cases do not establish those spatial relationships.

The 0.02 m trunk check cannot by itself bound the final spatial error. Compare trunk and foot displacements in the initial trunk frame within 0.5% of the supporting leg’s reference length, full orientation within 0.5° and segment size within 0.5% of rest length. Check duty, first and last holds, one-sided speeds and cut events separately. The shared-draw path and the staged consumers lack a passing full run and independent review.

- satisfied: false
