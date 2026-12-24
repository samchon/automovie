# src/models/gym/AutoMovieArchetypeCableMachine.ts#AutoMovieArchetypeCableMachine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One or two columns carry a weight stack, a pulley and a handle each. The pulley slides up its column, the cable turns any way about the pulley, and running the handle out raises the chosen plates by a ratio joint. A seat with a roller over the thighs makes a pulldown, and one with two foot plates makes a row. The compiler moves the joints, lays the cable again and weighs the lifted plates apart from the frame.

The part that is missing: the compiler has no line that runs over a round part with one tension along it. In `src/internal/strength-equipment/declareCableColumn.ts` the cable is three straight pieces that meet at the pulley's axle, a ratio joint moves the stack, and nothing pulls the handle back. The `@todo` there names the line that replaces them. Until then a motion takes the pull as the chosen weight over `ratio`.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every length, weight and angle of the frame, the stack, the seat and the handle is the author's own. The heights of the plates that rise and that stay follow from the pin's weight as declared arithmetic, and so does the way of the stack. The guide rods are 3/4 inch thick and a pulley 0.65 inch broad, as two makers state, unless the author says otherwise. The rods' distance, the pulley's arm, the carriage and the post of the knee roller follow the frame by an authored share until the author states them. The cases take the height, footprint width, weight, stacks, 2:1 ratio and slide of the Life Fitness adjustable crossover, and the height, width, stack and 1:1 ratio of the Bells of Steel pulldown.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests build a single column, a crossover, a pulldown and a row. They read the height, the weight and the chosen plates, raise the stack by the draw over the ratio, and pull the handle level, up and down from two heights. They work one column of the crossover while the other stays, seat a sitter under the pulldown's roller and stand a rower's feet beside the cable. They build the guide rods, the carriage, the pulley and the roller's post at an author's own sizes. They see an overloaded pin, a stack too tall, a handle on the floor, a pulley in its post and rods beside the plates reported. Until continuous integration runs them on this source, the section stays open.

- satisfied: false
