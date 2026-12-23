# src/templates/interaction/social/AutoMovieMotionHumanEmergency.ts#AutoMovieMotionHumanEmergency.rescueCarry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The plays of `Social.carry` for a carried casualty. A drag is a grip at each underarm, a backward lean and a `Base.travel` of the rescuer, with a `meetingLink` of the casualty.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The style, the load's key, the sites, the route, the lean and the lengths are parameters.

Broken: the author states the degrees of a lean that stands for the weight at the hands. The compiler has no load of a grip on another body. Repair, as the `@todo` at `leanDegrees` says: let the lean follow from the weight that the grips pull.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-rescue-over-shoulder` asks for a casualty who lies across the shoulders off the floor, the right hand in the bearer's, and stands afterwards. `social-rescue-two-person-seat` asks for a casualty who sits on hands that hold each other's wrists. `social-rescue-drag` asks for a casualty who comes along leaning back in both hands of the rescuer with both heels on the floor.

Broken: the compiler refuses a second bearer, so the two-person seat does not play. Repair, as the `@todo` at `ICarriedRescue` says: let two bearers carry one body.

Unproven: the other cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
