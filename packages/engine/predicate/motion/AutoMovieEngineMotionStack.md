# src/motion/AutoMovieEngineMotionStack.ts#AutoMovieEngineMotionStack.STAGES

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states that the list is the stages in run order, the order the modifier contract's stage union names.

# src/motion/AutoMovieEngineMotionStack.ts#AutoMovieEngineMotionStack.order

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the run order (by stage, then the act's own order within a stage) and that a new array is returned.

## @evidence contracts/development/implementation.md#principled-implementation

Each modifier is keyed by its stage's index times the list length plus its own index, a key unique per modifier, so the sort is a total order that keeps the act's order within a stage regardless of the sort algorithm's stability, and stages always run in the fixed order whatever order the act lists them in.

## @evidence contracts/development/implementation.md#efficient-algorithms

One key per modifier and one sort, `O(n log n)` in the number of modifiers, run once per act rather than per second.

# src/motion/AutoMovieEngineMotionStack.ts#AutoMovieEngineMotionStack.weight

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the weight outside the window, on the plateau and on each ramp, the ramp's source, which derivatives are continuous and the result's range.

## @evidence contracts/development/implementation.md#principled-implementation

Each ramp is the minimum-jerk share (Flash and Hogan 1985) from the engine's sampling owner, so the weight and its first two derivatives are continuous wherever a ramp has length; the rise and fall are combined by their minimum, scaled by the peak. A ramp of no length is a step, and a second outside the window weighs exactly 0, so an influence ends exactly where its window does.

## @evidence contracts/development/implementation.md#efficient-algorithms

Constant time per read: at most two minimum-jerk evaluations, no state and no allocation.

# src/motion/AutoMovieEngineMotionStack.ts#AutoMovieEngineMotionStack.apply

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states that each modifier, in run order, writes its target from the pose so far and blends toward it on its channels by its weight, and that a modifier of weight 0 is not written.

## @evidence contracts/development/implementation.md#principled-implementation

The stack is the layered blend of Unreal's animation graph and Godot's blend tree, with each modifier's influence window as Unreal's notify-state window. It holds no state: every second blends the pose the exclusive writers left at that second, so a second read alone equals the same second read inside a sweep. Writing and blending are the caller's, so the same stack serves any entity's channels and pose type.

## @evidence contracts/development/implementation.md#efficient-algorithms

One pass over the modifiers per second; a modifier of weight 0 is skipped before its writer runs, so a modifier outside its window costs one weight read.
