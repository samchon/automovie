# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.slideOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A move of the held prop by the leading hand, with a fixed grip of the other one and a claim of each hand's site through the hold.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The mark, both sites, the leading hand and the seconds are parameters. The right hand leads when none is stated. The height and the attitude are those of the entry, which the description says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-slide-on-surface` slides a box over a dining table. It asks for the stated travel over the floor, for a bottom that lies on the table's top from the start to `arrive` and for both grips at `arrive`. The test beside the file asks either hand to lead. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.liftTwoHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `slideOnSurface` with a target that changes the height alone.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The height, both sites, the leading hand and the seconds are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-lift-two-hand` asks for the stated rise without a drift over the floor and for both grips at `arrive`. The test beside the file asks either hand to lead and the other to hold its own site. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.setDownTwoHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `custodyPlace` of the leading hand onto the named support with the other hand helping until the landing, and a claim of each hand's site until then.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The support, both straight distances, both sites, the leading hand and the seconds are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `carry-set-down-two-hand` and `-left-lead` lower a box onto a dining table under either leading hand. They ask for the stated descent without a drift, for a box that stands on the table's top from `arrive` to the end and for empty hands then. The test beside the file asks for a load on the table before the hands leave. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.turn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` that stays at the entry root and arrives at a heading, with one `custodyCarry` of both hands.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The heading, both sites and the seconds are parameters. The steps are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-turn-in-place` asks at `arrive` for hips over the entry point that face the stated quarter turn, for a load that has moved and for both grips. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryBox

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `carry` whose load turns with the hands.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `carry` pass through.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-box` asks for a body on its mark at `arrive`, for a load moved as far as the walk and at its height, and for both grips. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryTray

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `carry` whose load stays upright.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `carry` pass through.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-tray` asks what `carry-box` asks, and for a floor of the tray that stays level within the site attitude all the way. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` and a move of the held prop that arrive together, with a claim of each hand's site.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the arrival, both sites, the leading hand and the seconds are parameters. The orientation says whether the load follows the hands or stays upright, and names no kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-generic-box` carries under a leading left hand and asks what `carry-box` asks. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryHang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A hung load is one `custodyCarry` and one `Reach.arm` that holds the hand down from its shoulder. A placed one is one `custodyMove` to its pose in the body's frame.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A hung load states how far the arm is stretched, as a share of its length, and how many degrees it is let out from the plumb, so it hangs alike on every body. A placed load states the author's own pose. Broken: the mass of the load moves nothing, and `aside` stands for a clearance of the legs that the compiler could find (the `@todo` at `hanging`). Repair: let a held weight act on its holder in the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `carry-hang-kettlebells` plays it over a walk. It asks from `arrive` to the end for elbows bent no more than an arm stretched as far as stated allows and for hands below and outside the hips, for each hand's grip and for a body that has walked. The test beside the file asks for a hand at the stated share of the arm. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.walkWithLoad

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `carryHang` over a `Base.travel`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the loads and the lengths are parameters. Broken: the mass of a load neither leans the body nor changes its step, as the `@todo` at `hanging` says. Repair: let a held weight act on its holder in the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `carry-walk-with-load` and `-heavy` hold an empty box and one of 20 kg at one place over one route. They ask for a body on its mark and for both grips, and the heavy one for a trunk that has come back. `carry-walk-with-load-hung` asks for a bell on a straight arm beside the leg over the same walk. Broken: the mass does not act on the holder, so the heavy case cannot hold. Repair: let a held weight act on its holder in the compiler, then run the cases.

- satisfied: false
