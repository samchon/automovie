# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.wait

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Wait for a named partner action and event with an explicit delay or a compiler latency request.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeeting.wait binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Wait for a named partner action and event with an explicit delay or a compiler latency request. The public SDK test "wait ends a phase the stated delay after the partner's event, or after the performer's own reaction, for any body", in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts`, plays two performers of one body, `m-average` or `f-small`, 1.5 m apart. Performer `a` plays an action anchored `signal` that publishes `cue` at 0.5 s. Performer `b` waits for it with `wait({ partner: "signal", event: "cue", delay })`, then opens `go`.

The test requires:

- with a `delay` of 0.25 s and of 0.5 s, `go` comes exactly that many seconds after `cue`;
- without a delay, `go` comes after `cue`, later than it, in the played film;
- the bounds every motion keeps, and the same poses from two plays.

It passes at HEAD.

The test does not measure the reaction's length against a cited range, or a wait for an entity's event.
