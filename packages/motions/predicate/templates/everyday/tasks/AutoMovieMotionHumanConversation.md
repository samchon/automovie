# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.gaze

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One call of `Look.glances`. The template gives the operation its place among the acts of a conversation.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The participant, the partner, the habit of looking and the turns pass through unchanged. The compiler draws the glances from the habit.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`talk-gaze-pair` lets two people of different build take two turns and asks for both eyes of each on the other's face a quarter of a second into each turn. The test beside the file asks for the longer looks of the listener. The share of a turn that the eyes rest on the partner is not measured. Repair: add a promise for that share.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.groupGaze

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One call of `Look.groupGlances`, which chooses whom each participant looks at.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The participant, the habit and the turns with their addressees pass through unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`talk-gaze-group` lets three people take three turns with changing addressees. It asks for the speaker's eyes on the one addressed and for the eyes of the other two on the speaker. The share of a turn that the eyes rest there is not measured. Repair: add a promise for that share.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.speakConversational

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A look at the partner, a bend of the chest, repeated dips of the head and strokes of the forearms, a face and the spoken line, each a part over the entered base. Every attitude of this file is made of these parts, and the function's name chooses the row that fills them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The row of the attitude holds authored degrees and rates, and each part gives way to the author's own. The nods and strokes a minute are counted out over the author's seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case names the partner, the time and the line alone. `talk-conversational` asks for the lean, a head that stays on the partner, two nods, two strokes of the right forearm, a still left one and a jaw that opens on the line. `talk-conversational-long` lasts three times as long and asks for six nods.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.speakExplain

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `speakConversational`, with this attitude's own row.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The row of the attitude holds authored degrees and rates, and each part gives way to the author's own. The nods and strokes a minute are counted out over the author's seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case names the partner, the time and the line alone. `talk-explain` asks for the lean, the look, an open jaw on the line and four strokes of both forearms.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.speakEmphatic

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `speakConversational`, with this attitude's own row.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The row of the attitude holds authored degrees and rates, and each part gives way to the author's own. The nods and strokes a minute are counted out over the author's seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`talk-emphatic` names the partner and the time alone and asks for the deeper lean, a lowered brow, four nods and four strokes of the right forearm. It has no line, because its face writes the mouth and needs a mix policy that the case does not state.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.speakArgue

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `speakConversational`, with this attitude's own row.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The row of the attitude holds authored degrees and rates, and each part gives way to the author's own. The nods and strokes a minute are counted out over the author's seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case names the partner, the time and the line alone. `talk-argue` asks for the lean, an open jaw on the line, a lowered brow until `release`, five nods and five strokes of both forearms. `talk-own-parts` states an own lean and nod and no strokes, and asks for those over the same brow.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.speakConfidential

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `speakConversational` without strokes. `Reach.face` holds a hand by the cheek.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The row of the attitude holds authored degrees and shares, and each part gives way to the author's own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case names the partner, the time and the line alone. `talk-confidential` asks for the lean, the look, the voiced jaw, a lowered brow and a right palm within six centimetres of the cheek. `talk-confidential-left` asks for the same of the left hand and for a right hand that stays away.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.speakFormalAddress

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `speakConversational`, with this attitude's own row.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The row of the attitude holds authored degrees and rates, and each part gives way to the author's own. The nods and strokes a minute are counted out over the author's seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case names the partner, the time and the line alone. `talk-formal` asks for a chest a degree back, the look, an open jaw on the line and three strokes of both forearms.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.activeListen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `speakConversational`, with this attitude's own row.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The row of the attitude holds authored degrees and rates, and each part gives way to the author's own. The nods and strokes a minute are counted out over the author's seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`talk-listen-active` names the partner and the time alone and asks for the lean, the look, a slight smile and three nods. `talk-answer-active` asks for the smile when the act starts with a partner's line.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.skepticalListen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same parts with a tilt of the head by `Look.tilt`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The row of the attitude holds authored degrees and rates, and each part gives way to the author's own. The nods and strokes a minute are counted out over the author's seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`talk-listen-skeptical` names the partner and the time alone and asks for a chest drawn back, a raised left brow, a crown tilted to the right and one nod. `talk-answer-skeptical` asks for the brow after a partner's line has ended.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.empatheticListen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same parts, with a tilt toward the other side and a face of sympathy.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The row of the attitude holds authored degrees and rates, and each part gives way to the author's own. The nods and strokes a minute are counted out over the author's seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`talk-listen-empathetic` names the partner and the time alone and asks for the lean, raised inner brows, a crown tilted to the left and three nods. `talk-answer-empathetic` asks for the brows when the act starts with a partner's line.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.boredListen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same parts without nods. With a propping hand, `Reach.face` brings its palm to the chin and the head goes over to that side.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The row of the attitude holds authored degrees and shares, and each part gives way to the author's own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`talk-listen-bored` asks for a slumped chest, drooping lids, a tilted crown and still arms. `talk-listen-bored-propped` and its left-handed twin ask for the deeper slump, the crown over to the propping hand and that palm within six centimetres of the chin. `talk-answer-bored` asks for the lids when the act starts with a partner's line. Whether the hand carries the head is not asked.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.ponderingThink

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two faces, one of the thought and one of its answer, a lift of the head with the second, and an optional hand on the chin or a temple by `Reach.face`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The length and the side are the author's. The four short lengths, the lift and the four weights of the faces are authored defaults that the author may replace. The side picks which eye channels carry the drift.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`talk-ponder-chin` asks for eyes up and the fingertip on the chin at `think`, raised brows and a chin lifted by eight degrees at `rest`. `talk-ponder-temple` asks for eyes aside and the fingertip on the temple, and `talk-answer-ponder` for eyes up after a partner's line.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
