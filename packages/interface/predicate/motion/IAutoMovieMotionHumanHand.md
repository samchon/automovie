# src/motion/IAutoMovieMotionHumanHand.ts#IAutoMovieMotionHumanHand.IFingering

## @evidence contracts/development/design.md#principled-representation

A closed union of the two fingered sequences the laws need, tagged by `type`: a piano passage is one hand's melodic line, fingered from pitch intervals, and typed text is both hands' keystrokes, fingered from which key each finger owns. The two inputs share no field the other reads, so one record with optional fields would admit a passage with both or neither.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two variants; another keyboard instrument or layout is an additive variant.

# src/motion/IAutoMovieMotionHumanHand.ts#IAutoMovieMotionHumanHand.IPiano

## @evidence contracts/development/design.md#principled-representation

A piano fingering is chosen for one hand from the notes' pitches in time order, so the passage is the hand and its notes. A chord or a leap no two fingers span is split by the law into passages of their own.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, the hand and the notes.

# src/motion/IAutoMovieMotionHumanHand.ts#IAutoMovieMotionHumanHand.ITyping

## @evidence contracts/development/design.md#principled-representation

Touch typing gives each key to one finger of one hand, so typed text names no hand: the keystrokes in time order fix every finger. The keystroke's instant is a phase instant, generic like every authoring prop, so the law presses each key at the instant it named.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and the keystrokes.

# src/motion/IAutoMovieMotionHumanHand.ts#IAutoMovieMotionHumanHand.IKeystroke

## @evidence contracts/development/design.md#principled-representation

A keystroke is the key and the instant it is struck. The key is the unshifted character printed on a US QWERTY key, or a space for the space bar, so each key has exactly one spelling and a shifted character is refused rather than guessed.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The key and one instant.

# src/motion/IAutoMovieMotionHumanHand.ts#IAutoMovieMotionHumanHand.IAssignment

## @evidence contracts/development/design.md#principled-representation

An assignment says which note or keystroke, which hand and which digit strikes it, so a law passes it straight to `press`. Typing also names the finger's home key, where the finger returns between strokes; a piano hand has no fixed rest, so the field is absent there.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The index, the hand, the digit and an optional home key.
