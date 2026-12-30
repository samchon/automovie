# src/primitives/pose/AutoMovieMotionControl.ts#AutoMovieMotionControl.turn

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares one signed coordinate run over a duration measured from a named or absolute start. The group publishes `begin` and `end`. A constant run keeps its signed rate. For a ramped run the author supplies both the ramp duration and the maximum share each ramp may occupy. The historical runs below used explicit keys with `sum` and `least` expressions in the builder.

`AutoMovieMotionControl.test.ts` plays both secant directions, rates at rest, joins and a reversal, sibling controls and starts from another scope, zero duration and missing roles, a capped ramp, "Bound the entire control ramp by its declared speed and acceleration", "a turn reserves the stated ramp share at each end" with shares 0.4 and 0.125, sampling rates at 8 and 16 subdivisions and checking the final angle (`AutoMovieMotionControl.test.ts:288-304`), "a ramped turn that begins at a moment joins the rest before it and the rest behind it" (angle samples and `assertJoined` at the cue, `begin` and `end`), the reported speed jump, a value out of range, "a manner varies a short straight turn..." from two table levels and "a seeded start and duration move the named turn and wheel release together" through `checkVaried`, which replays seeds 7 and 19 in fresh compilers and adds two table rows (`internal/test/staging/checkManner.ts:44-54`, `checkVaried.ts`, `withStageCompiler.ts:34-40`, `assertJoined.ts:72-100`).

Earlier CI passed all 17 cases in the cited Motions test file. Those results predate the current test changes.

`AutoMovieMotionControl.test.ts:607-623` cuts the two ramps at 0.125 s and 0.875 s. Both cuts retain the angle across the boundary, respectively 2.5° and 57.5°, and approach at 40°/s. Lines 364-376 compare the reported gap on `over/turn` against 150° minus the returned 120° stop. Earlier filtered runs failed twice in nine cases and then passed nine. The earlier check looked for the wrong path `over/way`.

Vitest previously passed all 35 cases across both Signal files and the Control file. The combined selection passed 41 of 42 cases. The failure concerned a slide in Contact.

The former `turnControl` wrote the same `duration` in the `end` bound and in the rates of `turn`. A draw per occurrence can differ across those statements even when its key is explicit. An unkeyed ramp also occurred in several fields. The existing fixed and table cases do not establish draw identity.

`turnControl.ts` now states `group.run` with the signed endpoints, the body and control, the local `begin` and `end` names, one duration and the optional pair of ramp seconds and limiting share. It retains an absolute origin only for a deferred start. The public run owns the keyed wish and end clock. The builder computes neither slopes nor intermediate angles. `AutoMovieMotionControl.test.ts` still inspects four explicit input keys in one case. That observation must address the run and its generated keys. The release, reversal, speed and missed-stop results above predate this declaration and cannot certify it.

A start given by a table or per-body draw is read on `begin`, which carries no body of its own. Unlike the generated run keys, the instant can miss a body-wide manner without `of`. Explicit selection of `begin` must continue to work. The general staging reader owns the missing association.

`turnControl` keeps the deferred start on `begin` inside the group containing the public `run`. `act` likewise keeps planned instants in the group of each movement. In Kinematics, `numberBodyIds` in `src/internal/staging-reading/statementBodyIds.ts` supplies the sole participating body to `drawNumber` and `plainNumber` without changing the address used by `findManners`. Explicit `begin` selection, omitted `of`, per-body seeds and an ambiguous group still need independent checks through the turn and timed attachment.

- satisfied: false

# src/primitives/pose/AutoMovieMotionControl.ts#AutoMovieMotionControl.attach

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a half-open `[from, to)` port-to-port attachment between two staged bodies by passing the authored endpoints, instants and optional location into one `IAutoMoviePartAttachment` record (`internal/control/attachPart.ts`); `to: null` lasts to the end of the staging. Nothing is computed.

`src/executable/cases/staged/composedPanel.test.ts` plays `attach` through `compiler.parts.scene`: support until `to` or to the end with `to: null`, continuity of pose and angular velocity across release, a missing port answering no play, a fixed tyre reporting `missed` with its compiled motion, and seeded release times. The fresh compilers repeat seeds 7 and 19 under both gravity directions (`composedPanel.test.ts:577-584,781-796`). `AutoMovieMotionControl.test.ts:183-231` uses `checkVaried` for the turn start and duration. It checks the wheel seat against the mount and the drop after release. `checkManner.ts:44-54` compares each replay through `assertJoined.ts:72-100`, including both sides of each event and group boundary.

Earlier CI passed all 21 cases in the two cited Motions test files. This includes the release case before the fresh-session checks were expanded.

`composedPanel.test.ts:744-796,821-827` compares the world samples on either side of release and at 2 s in fresh compilers for seeds 7 and 19. Each seed covers a regular bore under gravity and a wider bore under both gravity directions. Downward gravity seats the tyre. Reversed gravity with the wider bore gives free flight from rest. Each case checks vertical position and speed against those predictions.

`AutoMovieMotionControl.test.ts` previously passed the named and open-ended attachment cases. The two separate `composedPanel.test.ts` replays passed for seeds 7 and 19 respectively.

The original combined attachment case hit the 45 s local cap in three earlier attempts. The isolated case also reached the cap.

`composedPanel.test.ts:565-575,797-924` now reports four cases sharing a compiler when run together. The missing mount, both timed releases, the open attachment, and repeated and distinct seeds previously passed. The fixed tyre and midpoint release previously passed separately. The first ties the source of the missed attachment to the returned motion and measures its 20 mm offset while active. The second checks the support on both sides of release, the seat within 1 mm, the orientation and the angular velocity of π/4 rad/s. These two runs covered the four checks in pairs.

Earlier fresh-compiler checks passed under both directions of gravity for seeds 7 and 19 respectively. For seed 19 Vitest reported one pass in 38.08 s and exited with code 0. The local wrapper reached its 45 s limit and found the process already gone.

The earlier attachment sessions predate the current compilation changes. Independent review still needs the half-open release, the relative transform of the two ports, the carried size and the impossible connection findings on this revision.

- satisfied: false
