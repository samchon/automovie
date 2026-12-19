# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.driveTool

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held tool seated in a contact and turned with axial clearance; the Motion compiler solves the mating, turn and withdrawal while keeping the tool.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `gripDriveTool` operation built from props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.test.ts` ("driveTool seats the held tool's site on the jointed site, ...") plays a performer who takes up a socket wrench and drives a hex fastener before the chest by a quarter turn either way, for the `m-average` and `f-small` bodies. It checks that the wrench's `drive` site stays on the fastener's `drive` site from the turn to the withdrawal, that the right hand still grips the wrench afterwards, that the body keeps every motion bound and that two plays give the same poses. It also checks the refusals of a tool driving itself, misordered instants, a negative clearance and a tool the hand does not hold. The test fails until #5397 is resolved. On HEAD, every turn is refused because the right arm has no legal fixed wrist for the seated wrench on the displayed base. The miss is up to 103.1 mm and 100.86 degrees on `m-average`. A second finding says the act needs the right hand, which holds the wrench since `pickUp`.
