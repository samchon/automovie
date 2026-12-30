# src/primitives/pose/AutoMovieMotionSignal.ts#AutoMovieMotionSignal.speak

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States shapes, the coordinates the signal owns, cues with their shares, the change time, `ramp`, body and rank; contacts and goals win in the compiler. Shapes, cues, `change` and `ramp` pass into a `tracks` declaration of source `intervals` from `begin` to `end`, key times are the compiler's and nothing is read from a body (`internal/statement/declareTracks.ts`). `AutoMovieMotionSignal.ts:67,109-113` requires `ramp` and passes it to the track builder. It grows and fades the additions only, and owned coordinates follow the cues throughout.

`AutoMovieMotionSignal.test.ts` plays "a spoken shape ramps its addition without retiming its owned coordinate" with `ramp` 0 and 1. Lines 31-52 check the stored ramp, a turn of 20° and lifts of 50° or 45° half a second from each end, then 50° at 1.5 s. Other cases check holds, short cues, shares, pauses, end timing, "speak obeys rank, runs on a second body kind and handles early cues", a value beyond range and "a cue and a measured signal drive separate axes of one joint". `AutoMovieMotionSignal.manner.test.ts:24-65` varies when `speak` begins through `checkVaried` (`internal/test/staging/checkVaried.ts`: seeds 7 and 19 with fresh-session replay, then two table rows) and calls `assertJoined` in the pause, at the cue border and at `begin` and `end` (`assertJoined.ts:10-56`). The manner file previously passed in a local run.

Earlier CI passed all 11 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionSignal.test.ts:306-330` holds the turn at −10° before speech begins. The named signal yields to the hold until 1 s, then reaches 5° at 1.45 s and 20° at the next key at 1.9 s. An earlier local expectation of 20° at 1.5 s failed because the cubic was still joining the keys. The range check at lines 236-249 and 349-357 adds 120° to the owned rest of −80°. The upper limit of −5° proves that the 45° gap in the finding is unavoidable. The earlier check incorrectly counted speed and acceleration findings as the range finding. It now selects the named signal and compares its gap with the returned bend.

Vitest previously passed all 35 cases across both Signal files and the Control file. The combined selection passed 41 of 42 cases. The failure concerned a slide in Contact.

The earlier cases establish behavior on their recorded base only. The current `declareTracks` consumer needs an independent comparison of overlapping cue ownership, transition times, cut and returned joint angles at the edges.

- satisfied: false

# src/primitives/pose/AutoMovieMotionSignal.ts#AutoMovieMotionSignal.measure

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States authored samples, the tables that read them and the ramp as a `tracks` declaration of source `samples` from `begin` to `end`; sample seconds and table crossings are the compiler's. The builder evaluates no table and reads no body (`internal/statement/declareTracks.ts`).

`AutoMovieMotionSignal.test.ts` plays owned and added coordinates at sample seconds, "declaring the tracks leaves table crossings and interval values to the compiler", crossings through reversals and holds, `rank`, nonzero `ramp`, a value beyond range and separate axes of one joint. `AutoMovieMotionSignal.manner.test.ts:67-94` varies when `measure` runs through `checkVaried` (both seeds, fresh replay, two table rows) and calls `assertJoined` at `begin` and `end`, where the first and last samples lie, with `ramp` 0. The manner file previously passed in a local run.

Earlier CI passed all 11 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionSignal.ts:134-142` takes literal sample seconds and readings. `AutoMovieMotionSignal.test.ts:332-347` changes one at a time. Row 50 is reached at 1 s, 1.5 s or 0.5 s. Each run checks that the bend toward the plateau is incomplete halfway there and reads 20° on both sides of the crossing and end. The range case and lines 349-357 check the 45° gap from the requested 40° to the joint limit of −5°. The earlier assertion expected the wording for a nearest result. The finding instead proves the request exceeds the coordinate range.

Vitest previously passed all 35 cases across both Signal files and the Control file. The combined selection passed 41 of 42 cases. The failure concerned a slide in Contact.

There is no same-revision result for the sampled `declareTracks` path and all callers. Check the resolved row, the measured coordinate at its named second and any unreachable reading against the returned motion.

- satisfied: false
