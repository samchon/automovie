# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.press

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one fingertip pressing a target with a travel and optional drive; the Motion compiler solves the digit stroke and optional target articulation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls its private `declareHumanPress` builder with one key entry; that builder only wraps the given digit, target, travel and drive into a `pressSites` contact list with the supplied instants.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.press drives one fingertip down a key the arm has brought it to, and back up. The public SDK test "press drives the index tip down the key's dip on the key the arm brought it to and back up, and chord drives two tips down together, for any body", in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts`, plays `m-average` and `f-small`. A fixed `AutoMovieArchetypeUprightPiano` stands with middle C's top 0.35 m ahead at 0.95 m, its keys toward the performer, and the travel is the piano's own key dip. On phases `reach` 0.7 s, `touch` 0.3 s, `press` 0.25 s, `down` 0.2 s, `up` 0.25 s and `rest` 0.3 s, a `Reach.arm` `contact` goal lays the right index tip on middle C from `touch` to `rest`. `press` then presses that key from `press`, down at `down`, held to `up`, and resting by `rest`.

The test requires:

- the index tip meets middle C from `touch` to `press`;
- the tip drops by at least the dip less `AutoMovieGeometryFilmToleranceOperations.FILM_SITE` from `press` to `down`;
- the tip is back within `SITE` of where it was at `press` by `rest`.

At HEAD both bodies are refused at `groups[0][1].props.contacts[0].target`: the kept-arm digit misses its contact by 0.214 m (`m-average`) and 0.318 m (`f-small`) at 1.000 s. The kept arm reads only the lower layer, not the sibling reach. This is the open #5453.

The test does not measure a `drive` on an articulated target, the left hand, other digits, or the key's own travel.
