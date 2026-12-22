# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.slideOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A move of the held prop with a fixed grip of the left hand and a claim of each hand's site through the hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The mark, both sites and the seconds are parameters. The height and the attitude are those of the entry, which the description says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-slide-on-surface` asks for the stated travel over the floor, for no change of height and for both grips at `arrive`. The surface under the box is not staged.

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.liftTwoHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `slideOnSurface` with a target that changes the height alone.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The height, both sites and the seconds are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-lift-two-hand` asks for the stated rise without a drift over the floor and for both grips at `arrive`.

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.setDownTwoHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `custodyPlace` onto the named support with the left hand helping until the landing, and a claim of each hand's site until then.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The support, both straight distances, both sites and the seconds are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-set-down-two-hand` asks for the stated descent without a drift and for empty hands at the end. The test beside the file asks for a load on the table before the hands leave.

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.turn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` that stays at the entry root and arrives at a heading, with one `custodyCarry` of both hands.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The heading, both sites and the seconds are parameters. The steps are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-turn-in-place` asks for hips over the entry point at `arrive`, for a load that has moved and for both grips. The heading at the end is not asked.

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryBox

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `carry` with the type `box`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `carry` pass through.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-box` asks for a body on its mark at `arrive`, for a load moved as far as the walk and at its height, and for both grips.

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryTray

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `carry` with the type `tray`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `carry` pass through.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-tray` asks what `carry-box` asks. That the tray stays level on the way is not asked.

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` and a move of the held prop that arrive together, with a claim of each hand's site.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the arrival, both sites and the seconds are parameters. The type says whether the load follows the hands or stays upright.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-generic-box` asks what `carry-box` asks of the arrival and the grips.

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryHang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `custodyMove` for each load to its pose in the body's frame.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The loads with their hands and poses, and both lengths, are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-hang-kettlebells` plays it over a walk and asks for each hand's grip at `arrive` and at the end and for a body that has walked. The poses of the bells are not asked.

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.walkWithLoad

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `carryHang` over a `Base.travel`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the loads and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three `carry-walk-with-load-*` cases ask for a body that walks at least half its way and for both grips at the end. They play the same route, so an effect of the load on the walk is not asked.
