# src/templates/carrier/AutoMovieMotionHumanCar.ts#AutoMovieMotionHumanCar.getIn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.carEntry` brings one leg, the pelvis and the other leg in, and a `Clearance.keep` holds the crown clear of the door opening meanwhile.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Seat, opening, gap and seconds are given. The template states what must stay clear and by how much; ducking under the roof is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carrier-car-get-in` checks `leadIn`, `seated` and `swung` in that order and a seated end. The crown's gap is not asked. Unproven: the case is written, not run. Repair: judge the gap of the crown under the opening, and run it when the engine is finished.

- satisfied: false

# src/templates/carrier/AutoMovieMotionHumanCar.ts#AutoMovieMotionHumanCar.getOut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One support base lists what carries the body from the seat to the ground. A grip and two mechanism drives work the latch and the leaf, a clearance keeps the crown off the opening, and shutting the door adds two contacts and a second grip.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The caller gives every place, angle, posture and second. The postures of `EXIT` state the slant of the trunk and, under the roof, the bend of the knees. They leave out the hips and the ankles, which follow from the seat, the soles and the leaver's own legs; the tag at `EXIT` says what the fit does with them until then. For a door on the right the postures are declared as reflected, and the compiler does the reflecting. Balance over the feet and the way of each foot are left to it as well.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `cabin-exit-driver` and `cabin-exit-passenger` ask for the leaf swinging out, the chest rising and passing the seat, and a standing end; the driver also shuts the door. They do not ask for the crown's gap or which foot lands first. The test beside the file reads the declared order of supports for both sides. Rear doors have no case. Unproven: the cases are written, not run. Repair: judge the gap and the order of the feet, play a rear door, and run them when the engine is finished.

- satisfied: false
