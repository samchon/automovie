# src/templates/interaction/handling/AutoMovieMotionHeldTool.ts#AutoMovieMotionHeldTool.write

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A mark is one `AutoMovieMotionContact.slide` of the tip over the surface, and `AutoMovieMotionReach.bring` lifts the tip behind it.

The points of the way are the authored ones, each with its own instant `vertex0` and so on. A point in plain numbers is written as a place, and one that is drawn or read from a table as a declared shift. Corners pass through.

The tip is held on the surface in height and free along it. A turn that the author leaves out is held at 0. No curve is fitted through the points.

In `src/templates/interaction/handling/AutoMovieMotionHeldTool.test.ts`, "the tip passes each point of the mark at its second and stays on the surface until it is lifted, bearing %s" fails if a point or its moment is changed. "the tip rests at a corner and passes any other point with speed, corner %s" fails if a corner is lost or added. "the mark follows the same feasible clock with elapsed times and named beats, with or without a lift" fails if the two ways of stating a moment differ.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHeldTool.ts#AutoMovieMotionHeldTool.workHeld

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tool comes to its place by `AutoMovieMotionReach.bring`, and one `AutoMovieMotionContact.drive` works its joint: to the worked value, through the dwell at the same value, and back to the released one.

The drive begins with the act and arrives at `squeeze`. Its own waiting state therefore keeps the joint still while the tool is placed. The member sets out only at `placed`, because the approach of its contact names that moment.

The stance is stated on the way from `placed` to `squeeze`, or from the squeeze on where the member is there at once. Values, durations and the pace are authored. The force at the trigger is not asked for.

In `src/templates/interaction/handling/AutoMovieMotionHeldTool.test.ts`, "a tool is brought to its place, worked, held so and let go, bearing %s" fails if the joint moves before `squeeze` or during the dwell. "the joint waits until the member is there and goes back at the pace $pace" fails if the template replaces the pace. "a tool is worked where it is when nothing brings it to a place" fails if an absent place moves the tool.

- satisfied: true
