# src/motion/IAutoMovieMotionHumanContactWindowPropSupport.ts#IAutoMovieMotionHumanContactWindowPropSupport

## @evidence contracts/development/common.md#meaningful-documentation

The contract names the supporting prop and its optional point. A staged placement can also name the affordance that bears it, such as a branch shared by two footholds. Grip flags declare whether to transport the prop and whether to attach it to the displayed hand.

## @evidence contracts/development/design.md#principled-representation

The prop subject identifies the supporting object. The climb planner supplies each placement's identity and the actual affordance read from that object's branch geometry. Descent checks both foot plants against the branch affordances available on the requested prop at entry.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The contact support carries the affordance through prepared windows into the next action's entry. Each plant keeps its own point so consumers can distinguish its placement while resolving the shared branch.
