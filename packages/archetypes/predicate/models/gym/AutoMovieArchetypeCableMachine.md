# src/models/gym/AutoMovieArchetypeCableMachine.ts#AutoMovieArchetypeCableMachine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One or two columns carry a weight stack, a pulley and a handle each. The pulley slides up its column, the cable turns any way about the pulley, and running the handle out raises the chosen plates by a ratio joint. A seat with a roller over the thighs makes a pulldown, and one with two foot plates makes a row. The compiler moves the joints, lays the cable again and weighs the lifted plates apart from the frame.

- satisfied: false

The part that is missing: the compiler has no line that runs over a round part with one tension along it. In `src/internal/strength-equipment/declareCableColumn.ts` the cable is three straight pieces that meet at the pulley's axle, a ratio joint moves the stack, and nothing pulls the handle back. The `@todo` there names the line that replaces them. Until then a motion takes the pull as the chosen weight over `ratio`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every length, weight and angle of the frame, the stack, the seat and the handle is the author's own. The heights of the plates that rise and that stay follow from the pin's weight as declared arithmetic, and so does the way of the stack. A few small parts take a fixed share of the frame's tube or of the pulley: the guide rods, the pulley's arm, the carriage and the pulley's breadth, all in the same file. They are drawn details no measure of a maker states. The cases take the height, footprint width, weight, stacks, 2:1 ratio and slide of the Life Fitness adjustable crossover, and the height, width, stack and 1:1 ratio of the Bells of Steel pulldown.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests build a single column, a crossover, a pulldown and a row. They read the height, the weight and the chosen plates, raise the stack by the draw over the ratio, and pull the handle level, up and down from two heights. They work one column of the crossover while the other stays, seat a sitter under the pulldown's roller and stand a rower's feet beside the cable. They see an overloaded pin, a stack too tall, a handle on the floor and a pulley in its post refused. The tests are written and not run.

- satisfied: false
