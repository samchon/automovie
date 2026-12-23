# src/primitives/human/authoring/group/AutoMovieMotionHumanAgenda.ts#AutoMovieMotionHumanAgenda.command

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Stations, actors and routes are handed over as one agenda. Queues, walks and the order of service are run by the compiler as a simulation. The command waits as a whole: no evaluator answers it, so nothing chooses an actor's next job. The place carries the tag with the missing schedule over resources.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No arrival time is worked out here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The declaration is compared field by field. A second case names its routes as a parameter of the program, binds two actors, one counter and one box on an open floor and reads the plan: the counter must serve one after the other, the first must arrive after the straight walk, and the box must change its place once. It fails until the evaluator stands. The refusals the description lists, such as a duplicate id or an unknown station, have no case.

- satisfied: false
