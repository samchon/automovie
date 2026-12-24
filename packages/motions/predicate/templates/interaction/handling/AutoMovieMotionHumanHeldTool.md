# src/templates/interaction/handling/AutoMovieMotionHumanHeldTool.ts#AutoMovieMotionHumanHeldTool.write

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Trace.tool` of the pen's tip along a timed polyline in the paper's frame, over a base that requires the pen in the hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every point, every segment's seconds, the approach and the lift are parameters. The marks lie in the paper's plane.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-write-stroke` asks for a tip that moves over the sheet between both ends of the stroke, that keeps its height there and that rises afterwards. It refuses until the table, the sheet and the pen are supplied. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanHeldTool.ts#AutoMovieMotionHumanHeldTool.workHeld

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An optional `Custody.move` to the working pose and one `Hand.driveHeld` of the tool's joint.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tool, the digit, its site, the pose and the lengths are parameters. An omitted `upright` is `squeeze`, as its description says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-work-held-lever` asks for a lever that has moved at `actuated` and that is back at the end. The test beside the file asks for a working pose that lasts. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false
