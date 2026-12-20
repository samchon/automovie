# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.kinds

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The authored contact table is copied. It supplies its own timing evidence.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeeting.kinds binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The authored contact table is copied. It supplies its own timing evidence. The public SDK test "kinds lists each kind's roles, timing and source as a copy the caller cannot change", in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts`, requires two things. Every kind names a source and at least two roles. Changing a returned kind's width leaves the next call's value unchanged. It passes at HEAD.

The played `share` test reads the `handshake` and `highFive` roles and dwell ranges, as the `share` and `dwell` evidence states. No test checks the table's values against their cited sources.
