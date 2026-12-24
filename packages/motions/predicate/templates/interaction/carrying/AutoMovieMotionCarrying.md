# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.slideOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.slide` keeps the load on the surface and leads it along its way, and one `Contact.hold` keeps each grip.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The surface, the way, the seconds, the grips and the stance are parameters. Which side leads is stated by each grip.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A load goes to its place, stays on the table on the way, and two holders stay at their places on it. The stance is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.lift

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Handling.pickUp` lifts the load with the first holder. `Contact.hold` and `Closing.close` let the others take hold and let go with it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every grip, the seconds, the members, the goal and the stance are parameters. The moments of the further holders are those of the first one.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Two arms lift a load from a table and carry it level to its place, and both stay at their places on it. The members and the stance are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.setDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Handling.putDown` passes the load to its place. For each further holder `Contact.hold` keeps the grip until then, `Posture.show` opens the members and `Reach.bring` leads it back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place, the grips, the seconds, the open values and the ways back are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The load that two arms carried lies on its mark, both arms come back in their own times, and the act ends with the later one. The members are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.turn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Passage.turn` turns the body on the ends that bear it, and `Contact.hold` keeps each grip.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The facing, the ends, the seconds and the grips are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A body on four legs turns by 12 degrees and its load turns with it at the same distance. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Passage.steps` lets the body walk, `Contact.hold` keeps each grip, and `Reach.bring` keeps a frame of the load on the way and leads it to where it arrives.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The steps, the grips and both places are parameters. A box and a tray differ only in what is kept.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A load that hangs from a walker goes along at its speed and stays level. The place at the arrival is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carryHang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.bear` or `Passage.steps` states what the body does. For each load `Contact.hold` keeps the grip, `Reach.bring` its place and `Posture.show` the limb.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The loads, their grips, places and limbs, and the movement are parameters. No lean and no shorter step is stated for the weight, because the compiler takes the masses into the balance.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

One load stays at its place, one hangs from a limb with stated joints, and one goes along with a walker. That the weight changes the pose of the body is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
