# src/templates/interaction/handling/AutoMovieMotionHeldTool.ts#AutoMovieMotionHeldTool.write

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A stroke vertex was limited to literal surface coordinates. Variable X and Z offsets now go through the public point shift, anchored at the same vertex time as a fixed point. With a moving surface, compare both local coordinates and the tip velocity at the join. The varied stroke remains unverified.

`Contact.slide` binds the same varied tip and surface to the path and its contact. The lift starts at `strokeEnd`, even when a corner has stopped the pen. `AutoMovieMotionHeldTool.test.ts` must distinguish a change of tangent from a break in contact. Compare the surface-relative tip within 0.5% of the authored stroke extent and held angles within 0.5°. The current corner and moving-cut results are unknown.

`comes` gives each vertex its preceding event. `Contact.slide` keeps local Y at zero and leaves X and Z to the keyed surface path. `corner` is forwarded per point. The final vertex is `strokeEnd`, where an optional `Reach.bring` takes over. The moving join must distinguish a corner stop from a through point and compare the tip’s surface-relative height and rates after a timing change.

Composes a `Contact.slide` that draws the tip through the authored vertices, each after the previous by its own time, held on the surface plane, then the optional lift. Points, times, turns and lift are authored, and keeping the tip on the surface is the documented act.

`AutoMovieMotionHeldTool.test.ts` plays `lifts` set and null and open and held turns and reads a compiled stance bearing. `AutoMovieMotionHeldTool.manner.test.ts` checks surface vertices and lift through `checkVaried` (both seeds, fresh replay, two table rows).

`AutoMovieMotionHeldTool.test.ts:69` calls `assertJoined` for the arm and tip at three vertices, stroke end and return.

Earlier CI passed all 9 cases in the two cited Motions test files. Those results predate the current test changes.

Velocities measured along the played path show that the tip rests at a corner and passes the same point at more than 0.05 m/s when it is no corner, without leaving the surface. The lift takes over the speed at `strokeEnd` within 0.001 m/s. Both forms previously passed. Motions still needs a passing full run.

The varied writing case now checks the tip at `vertex0`, `vertex1` and the end of the lift. The second vertex is also `strokeEnd`. A correct midpoint height does not prove the handover to the lift on both sides. This replay is outstanding.

In `AutoMovieMotionHeldTool.manner.test.ts`, the stroke is interrupted between `vertex0` and `vertex1`. Its incoming tip motion is compared with the uninterrupted stroke, and the second tip must still reach the far vertex and lift.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHeldTool.ts#AutoMovieMotionHeldTool.workHeld

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`sharedNumber` binds `@HeldTool/worked` at both ends of the dwell. Two independent reads could alter the angle while the trigger should be stationary. `released` remains a separate input. Compare the pad position within 0.5% of the lever arm and angular displacement within 0.5°, or linear displacement within 0.5% of slider travel. `AutoMovieMotionHeldTool.manner.test.ts` still needs the unkeyed dwell with contact and rates.

The optional placement lock ends at `placed`. `Contact.drive` then locks the same coordinate until `squeeze` and keeps the working contact through the final key. `value0` and `value1` bound the dwell. Motions still needs the cut during travel and a distinct release value to establish pad contact and one-sided rates.

Composes the optional placing of the tool with its joint locked until `placed`, then a `Contact.drive` in which a member meets the joint, works it, keeps it and releases it. Values, pace and every duration are inputs.

`AutoMovieMotionHeldTool.test.ts` plays `position` set and null. `AutoMovieMotionHeldTool.manner.test.ts` checks pad contact, joint values and the travel to `worked` through `checkVaried`.

`AutoMovieMotionHeldTool.test.ts:141` calls `assertJoined` for the participating parts at `placed`, `squeeze`, `worked`, `release` and `end`.

Earlier CI passed all 9 cases in the two cited Motions test files. Those results predate the current test changes.

`pace` runs from the worked value to the released one, as its field says. What comes before is an approach. With an `even` pace the joint goes back at 25 degrees in 0.45 s within 0.5 degrees per second between its ramps, and with an early `peak` it is faster early. It stands still until the member is there and has no rate on either side of that moment. Both paces previously passed. Motions still needs a passing full run.

The worked joint and pad must now pass `assertActJoins` with the fingertip at `placed`, `squeeze`, `worked`, `release` and `end` under varying travel. The prior pace comparison alone does not establish those joins.

In `AutoMovieMotionHeldTool.manner.test.ts`, the interruption between `squeeze` and `worked` checks both tip motion and trigger travel. The second trigger must still reach its varied angle and return.

- satisfied: false
