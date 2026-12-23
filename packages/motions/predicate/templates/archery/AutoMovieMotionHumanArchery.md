# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.quiverDraw

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One precision `Grip.on` takes the arrow and carries it to a goal along the quiver's socket. A prepared carry keeps a named bow in the other hand, over whatever posture was entered.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lift is given, and a reach or lift time left out is an aimed length the compiler works out. Without a site the hand takes the arrow by `nockGrip`, as the parameter says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `archery-quiver-draw` checks the arrow in the right hand and the bow in the left at `drawn`.

Broken: no case plays an arrow in a quiver, so its way out is not asked. Repair: a case with a worn quiver that asks for the tip out of its mouth before the arrow turns.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.nock

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two arm reaches bring the bow's nock and the arrow's nock to one live frame before the chest, a `Custody.transfer` mounts the arrow on the bow at `release`, and a hand shape opens the fingers.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hold and release are given, and an omitted approach is aimed. The meeting place is a parameter in lengths of the arm, stated for the drawing hand. `NOCKING` is its default, exported and stated as authored.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `archery-nock` checks that the two nocks meet at `release` and that `nocked` comes before it.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.drawBow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A trunk turn, a look, the bow arm's reach and a carry of the bow hold the line, while `Grip.drive` slides the string and a hand shape hooks the fingers. The arrow's line runs from the anchor on the face to the mark. The bow's grip lies on that line where the bow arm is stretched, and the string stops at the anchor, so the length of the draw follows from the body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line of aim, the anchor, the stretch of the bow arm, the most the chest turns, the hook of the fingers and the three durations are parameters. `ANCHORS` holds three places on the face in hand lengths, exported and stated as authored. A string travel of the author's own replaces the anchor. The defaults are named beside each parameter.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `archery-draw` and `archery-draw-ear` nock and then draw. They ask for the right grip on the string at `drawn`, within 9 cm of the jaw or the ear, for a string at least 50 or 56 cm behind the grip of the bow, and for the string and the grip in one line toward the mark within 3 cm.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.loose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The drawn stance is declared again and a `Custody.loose` sends the arrow along its own line at `release`. The string drives back to rest while the open hand follows through.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Arrow speed, delay, release, follow-through and the way of the open hand past the anchor are given, with the form the bow was drawn in. The declaration lists published speeds to choose from. The flight is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `archery-loose` checks `drawn` before `release`, no right-hand grip on the arrow and a left-hand grip on the bow at `followThrough`, an arrow at least 5.5 m on by then, and an open hand that goes back at least 4 cm along the line.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
