# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pickUpCuts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A table of the windows in which a pick-up may be cut. It plays nothing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each window is a named instant of the action or its end. A carrier allows a cut from the closed grip on, because the prop then need not clear a support.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `handling-pick-up-cut-before-grip` and `handling-pick-up-cut-lifted` cut a pick-up in either window and check a carton that never moved with an empty hand, and a grip that lasts into the next act. `handling-pick-up-cut-refused` checks the refusal in between. `handling-take-from-carrier-cut-before-grip` and `-gripped` cut a take from a sheath in either window of a carrier and check a knife that stays with an empty hand, and a grip that lasts until the next act has drawn the knife. The test beside the file checks the windows of a pick-up. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownCuts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A table of the window in which a placement may be cut. It plays nothing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The window opens at the release, which the description says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-put-down-cut-released` cuts a placement at the release and checks a carton that stays on its mark and an empty hand. `handling-put-down-cut-refused` checks the refusal before it. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pickUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `gripOn` that takes custody at the handle, with a stage straight up and a stage to the carrying place.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The handle, the hand and the lift are parameters, and a lift of zero leaves both stages out. The compiler times an omitted reach by the hand's way, an omitted lift by its height and an omitted carry by the way of the lifted prop itself. An omitted `gripClosed` is no wait, as its description says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `handling-put-down-right`, `-left` and `-turned` check a grip on the carton from `gripClosed` and a carton that has risen by the lift at `lifted`. `handling-pick-up-carried` checks the place it is brought to. The test beside the file checks what times each omitted length. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.takeFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `pickUp` under its own name, with the cuts of a carrier.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `pickUp`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-take-from-carrier` checks a needle that does not move before the closure and then rises straight by the lift. In `handling-draw-from-carrier` a hand closes on a sheathed knife without a lift. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `custodyPlace` on a mark in the world, on a bone or at a socket of another prop.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target, both straight distances and the seconds of the opening are parameters. The compiler times an omitted carry by the way of the prop to its place, and an omitted release by the way of the hand back to where it held the prop. On a mark without a heading the prop may turn about the vertical, as its description says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `handling-put-down-right`, `-left` and `-turned` check a grip until `placed`, a carton that stays on its mark, one that has turned by the asked heading and an empty hand. `firearm-holster` places on a bone and `crossbow-load-bolt` at a socket. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownAperture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `custodyPlace` at a socket with a stage at each stated site before, at and after the opening.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The sites, the retreat and the seconds of the opening are parameters. The compiler times each omitted segment by the way between its two sites, and an omitted release by the way of the hand back from the seat.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-put-down-aperture` checks the point of a knife over the mouth of its sheath, a straight way in, a blade seated at its whole length and an empty hand. `handling-put-down-aperture-by-way` checks the tip of a rod at a site beside a tube, at its mouth, halfway down and at the bottom, each at its own second, and a straight way in. The tests beside the file check the refusal of a receiver that is not staged. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pour

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` that holds the lip above the mouth, upright, tipped and upright again, with one `custodyCarry`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The vessels, the hand, the tilt, the gap and the five lengths are parameters. The sites `lip` and `mouth` are the ones a vessel of this kind carries. Broken: `sourceMl`, `targetMl`, `capacityMl` and `transferMl` are asked of the author and move nothing, so a full jug and an empty one are tipped alike. Repair: liquid that passes from vessel to vessel, which the engine lacks; the `@todo` at the function says what then decides the tilt and the end of the flow.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-pour-into-cup` checks a lip above the mouth at both ends of the flow, the asked tilt between them, a jug upright again before it goes back, a grip throughout and a return to where it was. The liquid is not checked. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.drawFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `withdraw` from the seat of the carrier to its opening.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The carrier, its sites and the hands are parameters. The compiler times an omitted duration.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-draw-from-carrier` checks a knife whose point leaves the mouth of the sheath along its axis, by the length of the blade and the clearance, in a hand that grips it throughout. The tests beside the file check the refusal of a carrier that is not staged and a sheath that keeps its hand. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.bring

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` of a held site to its target and one `custodyCarry` for each hand that is given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The sites, their targets, the width and the hold are parameters. The compiler times an omitted approach by the slower hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-bring-needle-tips` checks both tips on their marks at `brought` and at the end. `finger-text-reply` brings a phone with one hand. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.play

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Hand.voice` of the score, with an optional support on the lap or a strap and an optional pedal.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The instrument, the score, the support, the pedal and the duration are parameters. The score times the approach and the passage.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-play-piano` checks three fingers of a hand on their keys, keys that have gone down by their dip and notes a beat apart. `handling-play-piano-pedal` adds a damper pedal that is down by its whole travel under the ball of the foot from the first note to the last, comes up again, and a foot back on the floor. `handling-play-guitar-lap` and `-strap` check two fingertips on their strings behind their frets, a hand that goes down across the strings, and a guitar that bears on the thigh or a strap that bears on the shoulder without slipping. No case joins the strap to the guitar, since each is worn by itself. The tests beside the file check the authored score and one fingering request. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.harp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `play` on strings with the prefix `string`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The harp and the passage are parameters. The names of the sites are those the description of the prop gives.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-play-harp` checks a finger over each string at its onset, a finger 1 cm or more off it from 0.15 s later to the end of the note, and notes a beat apart. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false
