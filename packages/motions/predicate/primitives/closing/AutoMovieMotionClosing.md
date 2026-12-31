# src/primitives/closing/AutoMovieMotionClosing.ts#AutoMovieMotionClosing.close

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares members that close on something until they touch it. The author names the solids, the joints that may move each member, the opening bends, the permitted depth, the delay and spread of each member, and how the members part. Where a member stops is not stated. It follows from one clearance goal per member with `most: 0`, and the compiler finds it from the shapes.

The public parts are a `solid` meeting with the authored `depth`, a clearance goal per member at `begin` and another when it closes, joint wishes through `valued`, and instants. `open`, `closed` and `end` follow one another through `comes`. A delayed member refers to `closed` with its `later`, the parting starts `begins` before `end`, and `apart` ends `solid` seconds after it. Differences in time are `sum` declarations with the factor -1.

Members with the same literal delay share one interval, and each keeps its own goal. This merges identical declarations and compares no solution. A deferred delay becomes a named instant that may not come before its origin. A deferred parting time is a shared number marked `positive`, which the compiler checks. For a deferred tail the `apart` meeting is listed first and spans the whole act, so the documented order of meetings decides which law holds.

Two inputs have no effect under a stated condition. `parts` counts back from `end`, and `lasts: null` declares no `end`, so nothing about parting is declared then. The type says so. A literal `solid: 0` names an interval without duration, and no meeting is declared for it.

`Exercise`, `Exchange`, `Pistol` and `SelectiveSetDown` call this primitive with their grasps. The cases in the three `AutoMovieMotionClosing` suites have not run on this revision. The precedence of the two meetings around a deferred tail still needs an engine case, and independent review is outstanding.

- satisfied: true

# src/primitives/closing/AutoMovieMotionClosing.ts#AutoMovieMotionClosing.thread

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares members that stand in gaps, such as fingers between the fingers of another hand. The author lists each member with the frames that bound its gap, the held directions and the joints that may move it. The compiler finds the middle of a moving gap and the bend of the member.

Each member becomes one public frame goal. Its target is a `between` frame that names the bounding frames with the weight 1, so the mean is declared and never worked out here. A turn that `hold` leaves out is open through `OPEN_TURNS`, and a stated one replaces that. `by` is passed on as given.

`meets` names `arrival` from `begin` and, for a finite stay, `end` from `arrival`. `keeping` gives the goal a single moment for a literal stay of zero and an interval otherwise. For a deferred stay the interval carries the rule for coincident ends, so a stay that resolves to zero keeps its wish. Every member approaches from `begin`.

The staged embrace in `embraceCases.ts` threads the fingers of two bodies with it. `AutoMovieMotionClosing.test.ts` covers a moving gap, several members, a gap out of reach, and a stay that ends at the arrival by a literal zero, by the arrival itself or by another instant at the same time. Those cases have not run on this revision, and independent review is outstanding.

- satisfied: true
