# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.gaze

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One call of `Look.glances`. The template gives the operation its place among the acts of a conversation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The participant, the partner, the habit of looking and the turns pass through unchanged. The compiler draws the glances from the habit.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for the partner as the target on every turn and for the subject as speaker or listener. A case has to measure the share of each turn that the eyes rest on the partner.

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.groupGaze

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One call of `Look.groupGlances`, which chooses whom each participant looks at.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The participant, the habit and the turns with their addressees pass through unchanged.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for a speaker who looks at the addressee and for everyone else to look at the speaker. A case has to measure that over the turns.

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.speakConversational

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A look at the partner, a bend of the chest, repeated dips of the head and strokes of the forearms, a face and the spoken line, each a part over the entered base. Every attitude of this file is made of these parts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lean, the tilt, the nods, the beats, the hand, the face, the line and the seconds are parameters, and an omitted one is absent. `SPEECH_ATTITUDES.conversational` is an exported set of authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `talk-conversational` asks for a chest within half a degree of the lean at `talk` and for a jaw that is open while the line lasts. The nods, the strokes and the look are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.speakExplain

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `speakConversational`. The preset gives both forearms their strokes.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `SPEECH_ATTITUDES.explaining` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `talk-explain` asks for the lean at `talk` and for an open jaw while the line lasts. The strokes of the forearms are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.speakEmphatic

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `speakConversational`. The preset adds a face to a deeper lean.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `SPEECH_ATTITUDES.emphatic` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `talk-emphatic` asks for the lean and for a lowered brow at `talk`. It has no line, because its face writes the mouth and needs a mix policy that the case does not state.

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.speakArgue

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `speakConversational`, with a face and strokes of both forearms in the preset.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `SPEECH_ATTITUDES.arguing` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `talk-argue` asks for the lean at `talk`, for an open jaw while the line lasts and for a lowered brow until `release`.

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.speakConfidential

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `speakConversational`. The preset has no strokes and holds a hand by the cheek with `Reach.face`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `SPEECH_ATTITUDES.confidential` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `talk-confidential` asks for the lean, the voiced jaw and a lowered brow. Whether the hand is at the cheek is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.speakFormalAddress

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `speakConversational`, with slow strokes of both forearms and a chest a little back in the preset.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `SPEECH_ATTITUDES.formal` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `talk-formal` asks for the lean at `talk` and for an open jaw while the line lasts.

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.activeListen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `speakConversational` without strokes: the look, the lean, the nods and a face.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `LISTEN_ATTITUDES.active` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `talk-listen-active` asks for the lean and a slight smile at `talk`. `talk-answer-active` asks for the smile when the act starts with a partner's line. The nods are not counted.

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.skepticalListen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same parts with a tilt of the head by `Look.tilt`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `LISTEN_ATTITUDES.skeptical` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `talk-listen-skeptical` asks for a chest drawn back by the stated lean and for a raised left brow. `talk-answer-skeptical` asks for the brow after a partner's line has ended. The tilt is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.empatheticListen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same parts, with a tilt toward the other side and a face of sympathy in the preset.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `LISTEN_ATTITUDES.empathetic` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `talk-listen-empathetic` and `talk-answer-empathetic` ask for raised inner brows at `talk`. The lean and the tilt are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.boredListen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same parts without nods. A second preset props the head on a hand by `Reach.face`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `LISTEN_ATTITUDES.bored` and `LISTEN_ATTITUDES.boredPropped` hold authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `talk-listen-bored`, `talk-listen-bored-propped` and `talk-answer-bored` ask for drooping lids at `talk`. Whether the hand carries the head is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.ponderingThink

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two faces, one of the thought and one of its answer, a lift of the head with the second, and an optional hand on the chin or a temple by `Reach.face`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The four lengths, the lift, the hand and the four weights of the faces are parameters. The side picks which eye channels carry the drift. `PONDER_FACE` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `talk-ponder-chin` asks for eyes up at `think` and raised brows at `rest`, `talk-ponder-temple` for eyes aside, and `talk-answer-ponder` for eyes up after a partner's line. The hand and the lift of the chin are not asked.
