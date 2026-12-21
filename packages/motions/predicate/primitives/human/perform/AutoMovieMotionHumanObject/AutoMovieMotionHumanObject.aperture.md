# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.aperture

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The prop id and optional opening id select a passage. The compiler checks clearance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanObject.aperture` returns `{ type: "aperture", entity: subject, ...(id === undefined ? {} : { id }) }` without reading model geometry or testing passage clearance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCar.test.ts requests crown clearance through the driver opening and requires a seated exit. The case has not been run on the new SDK.
