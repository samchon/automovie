# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.chord

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares several fingertips pressing their targets together or in order as a `pressSites` operation; the Motion compiler fits the chord and digit contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls its private `declareHumanPress` builder, which maps the authored keys into `pressSites` contact records with the caller's timing and adds no pose, digit angle or distance calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.chord drives several fingertips down their keys together. The public SDK test "press drives the index tip down the key's dip on the key the arm brought it to and back up, and chord drives two tips down together, for any body", in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts`, plays `m-average` and `f-small` on the same piano and clock as `press`. The arm lays the right index tip on middle C from `touch` to `rest`. `chord` then presses middle C with the index tip and the D above it with the middle tip, from `press`, down at `down`, held to `up`, and resting by `rest`.

The test requires:

- the index tip meets middle C from `touch` to `press`;
- the middle tip meets D at `press`;
- each tip drops by at least the key's dip less `AutoMovieGeometryFilmToleranceOperations.FILM_SITE` from `press` to `down`;
- each tip is back within `SITE` of where it was at `press` by `rest`.

At HEAD both bodies are refused at `groups[0][1].props.contacts[0].target`: the kept-arm digit misses by 0.214 m (`m-average`) and 0.318 m (`f-small`) at 1.000 s. This is the open #5453.

The test does not measure keys pressed in order rather than together, more than two digits, or the left hand.
