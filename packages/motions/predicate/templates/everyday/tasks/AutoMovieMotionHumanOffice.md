# src/templates/everyday/tasks/AutoMovieMotionHumanOffice.ts#AutoMovieMotionHumanOffice.openCloseLaptop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Grip.drive` pinches the edge of the lid and swings it, and a `Reach.arm` goal rests the other palm on the deck from the grip until the lid has turned.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The angle of the open display and the seconds of the turn are given by the author. Shutting asks for the end of the hinge, and both ways of the hand are lengths the compiler measures. The pinched site and the site under the palm are named by the author, so a laptop with other names plays as well.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `office-laptop-open` and `office-laptop-close` ask for a right grip on the edge while it turns, for a left palm on the deck, for an edge that rises or falls at least 10 cm and for a deck that stays. The first also asks for eyes on the display. Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanOffice.ts#AutoMovieMotionHumanOffice.mouseAndKeyboardWorkflow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each beat is written with one or two primitives and the beats follow on one clock. Typing is `Hand.type`. A mouse is held by `Grip.on` while `Hand.pressSites` presses its buttons and `Mechanism.drive` turns its wheel. Fingers on a trackpad are `Hand.sequence` over a wrist held by `Reach.arm`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every place of the mouse, every press and every slide has the author's own seconds and frame. The length of typing is that of the typing operation, which the compiler plans.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `office-computer-work` types a word, slides the mouse, clicks twice, opens a menu, rolls the wheel and leans in to read. It asks for the grip on the mouse, for a mouse that went to the left and then stayed, for the index and the middle fingertip on their buttons when these are down, and for a chest bent forward while reading. The turn of the wheel is played but not judged. `office-trackpad-scroll` asks for two fingertips on the pad that go away from the reader in each of two slides. Unproven: the cases are written, not run. Repair: judge the turn of the wheel, and run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanOffice.ts#AutoMovieMotionHumanOffice.sketchAndFlipNotebook

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The point of the pen is the effector of a `Reach.arm` with one goal and one trace. The other palm is a second `Reach.arm`. A click is `Hand.press`, and a leaf is turned by `Grip.drive`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A drawing is a list of points and seconds, and the function hands it on unchanged. Points off the page are written by the author, as in the preset of two lines. The free edge of the leaf is `page-edge` unless the author names another site.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `office-notebook-write-and-turn` asks for a thumb on the pen's button, for the point at the marks of both lines and 15 mm off the page between them, for a left hand on the page, and for the edge of the leaf at least 20 cm over to the right. `office-notebook-sketch` asks for the first four strokes to and fro. `office-notebook-sign` asks for the pen off the page before the last line. Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanOffice.ts#AutoMovieMotionHumanOffice.whiteboardPresentAndErase

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Writing shares the traced point of the notebook and may stand on `Base.footwork`. Wiping is one `Grip.on` of the eraser with a goal, a trace of its felt and a place to lay it down. A laser pointer is a `Reach.arm` with an aimed frame at each place, and a thumb that keeps its button down by `Hand.press`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The steps name instants of the writing, and where they land is the author's. The direction of the beam is an aimed frame, so no angle toward a place on the wall is worked out.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `office-whiteboard-write` asks for the tip at four marks of the board, for each foot 25 cm further right by its instant and for a head that turns to the audience. A stylus writes in it, because the marker of the archetypes cannot lose its cap, and no function here takes a cap off. `office-whiteboard-erase` asks for the felt at the first and the last corner and past the middle in between, and for the eraser back where it lay. `office-laser-point` asks for a mouth that stays in place while the pointer turns from one side to the other. Whether the beam meets the place itself is not judged. Unproven: the cases are written, not run. Repair: judge the line of the beam at each place, and run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanOffice.ts#AutoMovieMotionHumanOffice.readDocumentOrBook

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.share` moves the prop with the hands that hold it. A leaf is `Grip.drive`, and a fold that snaps back is `Mechanism.drive` under a `Grip.on`. The eyes follow the page by `Look.at`, and a repeated `Pose.add` turns the head along the lines.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The number of lines and the degrees to either end of a line are stated for each stretch. The second hand holds from the first word to the first turn and again after each, which is bookkeeping of names and not of seconds. The hinge of a snapped fold is `fold` unless the author names another joint.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `office-read-book` asks for the left grip on the edge of the leaf while it goes at least 20 cm over, and for a head that turned between two points of the lines. `office-snap-newspaper` asks for a crease that opens and is back where it was. `office-read-document` asks for both hands on a folder while it is read and for one of them gone at the end. No newspaper is among the archetypes, so a folded map stands in for it. Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanOffice.ts#AutoMovieMotionHumanOffice.zipAndSlingBag

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A zip is `Mechanism.drive` of its slider under a `Grip.on` that follows the pull, with the other hand on a steady site. Taking something out and slinging the bag are each one `Grip.on`, with stages over the mouth of the bag or above the shoulder, and the slung strap ends in a wear target.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place over the mouth, the place where the thing ends and the way of the strap past the hip are frames of the author. Nothing here searches for a way around the bag or the body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `office-bag-open` and `office-bag-close` ask for a pull that runs at least 20 cm, right to open and left to shut, with both hands on the bag. `office-bag-retrieve` asks for a stamp that rises at least 30 cm and is held at its place at the end. `office-bag-sling` asks for the strap on the right shoulder and an empty right hand. Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanOffice.ts#AutoMovieMotionHumanOffice.deskPaperworkAndStamp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A stack is tapped by `Custody.share` with both hands. Stapling moves the sheet by `Custody.move` while `Mechanism.drive` presses the stapler under a palm that rides on it. A stamp is one `Grip.on` with three goals of its face. A drawer is one `Mechanism.drive` out and back under one `Grip.on`, with `Custody.place` for the folder in between.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stack's places on an edge and over it are both given, and the function repeats them once for each tap. The joint and the pad of the stapler are those of the archetypes unless the author names others. The way of the drawer is the author's choice. Broken: the degrees of the stapler's arm are asked of the author, although they follow from the stapler, because a drive has no way to ask for the far end of a joint. Repair: ask for that end when the engine has it, as the tag at `IStaple.degrees` says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `office-jog-stack` asks for a folder that comes down on its edge and rises after each of two taps, with both hands on it. `office-staple` asks for a pad pressed at least 6 mm under the right palm and for a sheet that stays meanwhile. `office-stamp` asks for a face flat on the ink and then on the sheet, and for the stamp back where it stood. `office-file-in-drawer` asks for a drawer that opens and shuts at least 25 cm and for a folder that went down into it. Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
