# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a hand reaching a site, closing, moving a gripped prop through stages and opening, with optional placement and custody; the Motion compiler solves the reach, digits, prop path and release.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only returns the literal `gripOn` operation containing the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.test.ts` ("on closes either hand on the named handle from the closure to the opening, ...") plays the right and the left hand gripping their own handle of a steel bar, for the `m-average` and `f-small` bodies. It checks that the handle stays in the hand's grip socket and the grip contact is open from the `grip` event to the `release` event, that no grip remains at the film's end, that the body keeps every motion bound and that two plays give the same poses. It also checks the refusals of a site the prop does not declare and of custody taken with a release. The test fails until #5397 is resolved:

- on HEAD, the grip socket lies 48.6 mm from the handle on `m-average` and 40.2 mm on `f-small` at the `grip` event;
- the undeclared site is refused as `reach` on `operands[0].props.affordance` rather than as `affordance` on `operands[0].props.target.site`.
