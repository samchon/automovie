# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareGrip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The hand selects its grip site. A named bone selects a link. The compiler evaluates either frame at the requested film second.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanObject.prepareGrip` selects either `{ type: "site", site: "gripLeft" | "gripRight" }` or `{ type: "link", link: grip.bone }` with optional `entity: performer` without reading bone transforms or prepared sockets.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.test.ts compares both socket frames with the hand joints and the worn link with the head. The case has not been run on the new SDK.
