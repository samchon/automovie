# src/primitives/pose/AutoMovieMotionControl.ts#AutoMovieMotionControl.turn

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares the turn of one control from one value to another, such as a door, a switch or a wheel. The author names the body and the control, both values, the start, the duration and, where wanted, a ramp with the largest share it may take. All of them stand in the public `run` of the group.

`turnControl` (`src/internal/control/turnControl.ts`) writes the run and the instant `begin`. A literal start is a second of the staging. A moment is tied to `begin`. A deferred number of seconds counts from an instant at second zero, because a public second accepts a literal only. The run refers to `begin` and names `end`, which the compiler places.

No slope, intermediate angle or end time is worked out here. Whether the ramp fits into the duration is decided by the compiler from `seconds` and `share`. Equal values, a duration of zero and an unknown control are passed on.

`controlCases.ts` opens and closes its parts with it. `AutoMovieMotionControl.test.ts` reads the declared `run` with both values, the duration and the ramp. The suite has not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/pose/AutoMovieMotionControl.ts#AutoMovieMotionControl.attach

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares that one part is mounted on another for a time, such as a door on its frame until it comes off. The author names the port of the support, the port of the base and both moments. `attachPart` (`src/internal/control/attachPart.ts`) returns the public part attachment with these values and an interval made by `during`.

The interval refers to moments of the staging, or is open where `to` is null. No transform between the two ports is computed. A port that does not exist remains named in the result, and the compiler reports it when it assembles the parts.

This is the only primitive that returns an attachment instead of a group, because the scene and not the staging takes it. `controlCases.ts` and `composedPanel.test.ts` pass it to the compiler. The release, the open attachment and the missing port in `composedPanel.test.ts` have not run on this revision, and independent review is outstanding.

- satisfied: true
