# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.quiverDraw

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One precision `Grip.on` takes the arrow and carries it to a goal along the quiver's socket. A prepared carry keeps a named bow in the other hand, over whatever posture was entered.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lift is given, and a reach or lift time left out is an aimed length the compiler works out. The site `nockGrip` is the name an arrow carries when the author writes none.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `archery-quiver-draw` checks the arrow in the right hand and the bow in the left at `drawn`. That the arrow clears the quiver before it turns is not asked.

# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.nock

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two arm reaches bring the bow's nock and the arrow's nock to one live frame before the chest, a `Custody.transfer` mounts the arrow on the bow at `release`, and a hand shape opens the fingers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hold and release are given, and an omitted approach is aimed. The meeting place stands in the template as shares of the arm: 0.08 to the drawing side, 0.04 up and 0.34 ahead of the chest.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `archery-nock` checks that the two nocks meet at `release` and that `nocked` comes before it.

# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.drawBow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A trunk turn, a look, the bow arm's reach and a carry of the bow hold the line, while `Grip.drive` slides the string and a hand shape hooks the fingers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line of aim and the three durations are given. The archer's form stands in the template as shares of the arm, an anchor at 0.14, 0.08 and -0.14 and a bow arm at 0.72, with a trunk turn of at most 35 degrees and fingers curled 55. The string travel to that anchor is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `archery-draw` nocks and then draws, and checks the right grip on the string at `drawn` after `draw`. The anchor beside the eye is not asked.

# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.loose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The drawn stance is declared again and a `Custody.loose` sends the arrow along its own line at `release`. The string drives back to rest while the open hand follows through.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Arrow speed, delay, release and follow-through are given, and the declaration lists published speeds to choose from. The follow-through place stands in the template, 0.16 of the arm outward and 0.08 m below the anchor. The flight is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `archery-loose` checks `drawn` before `release`, no right-hand grip on the arrow and a left-hand grip on the bow at `followThrough`. Where the arrow goes is not asked.
