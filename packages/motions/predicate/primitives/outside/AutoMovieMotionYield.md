# src/primitives/outside/AutoMovieMotionYield.ts#AutoMovieMotionYield.give

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States the frames and joints with their sizes, when the body is farthest, how long it stays and when it is back, as additions over whatever else it does. The keys 0, 1, 1, 0 at the authored moments are the shape of a give and return, and no value is derived from a body. `given`, `leaves` and `end` follow `rises`, `holds` and `returns`; a target's `delay` shifts its interval and all its keys alike.

Adjacent targets with the same literal delay share one addition, and symbolic or drawn delays and non-literal targets keep their own (`AutoMovieMotionYield.ts:77-97`, `literal()`). The order, targets and draws are preserved, so this groups unchanged declarations and computes nothing.

`AutoMovieMotionYield.test.ts` checks the grouping of 8 and 16 targets and keys of delayed groups ("Reuse equivalent delay groups and strike conditions...") and one delayed frame inside a cut; it plays a joint and a frame going and coming back, and a numeric delay against a contact and an impossible size. `AutoMovieMotionYield.manner.test.ts:18-61` varies the first joint's factor, rise, hold, return and the second joint's delay. It measures the delay at the lift midpoint and checks the tip at `begin`, `given`, `leaves` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 9 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionYield.test.ts` compares fixed delays cut before and after the shifted keys, then draws a shared delay and checks both sides of all four keys and zero joint rates. Seeds 7 and 19 replay in fresh compilers. Both cases previously passed. The separate frame addition passed the measured loss comparison.

In an earlier run, a 120° addition from −80° reached the −5° stop but reported only 0.050132 removed. Kinematics now compares the played joint with its curve before the stop. `AutoMovieMotionYield.test.ts` verified the removed share of 0.375. The varied sizes, timing, delays and returns passed.

The keyed body draw in the replay names its own lag. Without a key, the offsets attached to `begin`, `given`, `leaves` and `end` have different moment origins. A single unkeyed delay could therefore change the length of a phase. Motions needs one compiler binding per target, even for adjacent targets that reuse the same delay object.

`give` now names each variable delay by its input index through `sharedNumber.ts`. The interval and all curve keys of one addition use that same number. Distinct delayed targets keep distinct names. The original grouping of adjacent literal delays is unchanged. The keyed body case and the grouping case do not establish constant phase lengths for unkeyed occurrence draws after a cut.

When every delay was omitted, the early `giveAt` branch put even variable factors for different bodies in `gives`. A draw per body could then see several bodies. Adding a delay only to a later target also changed the earlier target's field and statement id. Motions must apply the same grouping rule with and without explicit delays.

`give` now routes every nonempty list through the adjacent-target grouping rule. A symbolic factor or frame keeps its own addition even without a delay. Adjacent literal targets with equal delays still share the curve in input order. The empty list still reaches the staging reader. The 8- and 16-target cases do not establish body-specific draws for two undelayed targets, stability when a later target changes or the reported removal at the returned peak on this revision.

- satisfied: false
