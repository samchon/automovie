# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareSeat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The carrier id and optional seat point select a seat. The compiler follows the linked supports on the moving carrier.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanObject.prepareSeat` returns `{ carrier }` or `{ carrier, point }` as a plain seat reference without inspecting carrier meshes or seat frame offsets.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCar.test.ts checks the pelvis and both footrests during entry. The case has not been run on the new SDK.
