# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.pressSites

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `pressSites` operation holding contacts, default side and instants for pressing one or more targets; the Motion compiler solves hand placement and contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and tags the supplied props directly as `pressSites`, computing nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.pressSites carries the hand over each target in order and presses it. The public SDK test "pressSites carries the hand over each key in order and presses it, the arm moving between them, for any body", in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts`, plays `m-average` and `f-small`. A fixed numeric-keypad `AutoMovieArchetypeKeyboard` lies 0.35 m ahead at 0.95 m, its typing edge toward the performer. In one phase as long as the operation, the right index tip presses `j`, `k` and `l` from `start`.

The test requires:

- `press1`, `press2` and `press3` come in that order;
- at each `press<i>`, the right index tip meets its key;
- the right wrist moves at least `AutoMovieGeometryFilmToleranceOperations.FILM_SITE` from `press1` to `press3`.

Every case passes at HEAD for both bodies.

The test does not measure the published contact windows (see `type` and `voice`, #5452), kept arms, the left hand, other digits, or a stated travel.
