# src/primitives/outside/AutoMovieMotionYield.ts#AutoMovieMotionYield.give

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares how something gives under a push and comes back, such as a branch, a cushion or a shoulder under a recoil. The author names the coordinates or frames that give, how far each goes, their delays, and the times to give, to stay and to return.

The result is made of public `addition` statements. Their curve has the value 0 at `begin`, 1 at `given`, 1 at `leaves` and 0 at `end`. These numbers are the shape of the act, and the authored factor or move of each target scales it. With `holds: null` the key at `leaves` is absent and `leaves` equals `given`. No spring, mass or decay is computed.

`given`, `leaves` and `end` follow one another through `comes`. The delay of a target is an offset on each of these references. A deferred delay is named by the index of its target, so all four keys of that target read one draw.

Neighbouring targets with the same literal delay and only literal amounts share one statement. The test `literal` looks at the kind of a number and never at its size. Any target with a deferred amount gets its own statement, so its draw belongs to its own body. An empty list still produces one statement, and the compiler can report it.

`Shooting` states its recoil with this function, and `weatherCases.ts` bends plants with it. The delays, the return and the scope of draws are cases in the two Yield suites. They have not run on this revision, and independent review is outstanding.

- satisfied: true
