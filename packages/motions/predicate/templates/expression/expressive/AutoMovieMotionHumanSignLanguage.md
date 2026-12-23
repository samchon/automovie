# src/templates/expression/expressive/AutoMovieMotionHumanSignLanguage.ts#AutoMovieMotionHumanSignLanguage.signPhrase

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.both`, or a `Reach.arm` when only one hand signs, goes through the locations and the movements of all signs, and a `Hand.sequence` for each hand gives the handshapes. The cues are a `Pose.add` for a nod, a shake, a raised chin and raised shoulders, a `Look.tilt`, a `Trunk.turn` and a `Trunk.lean` for the turn into another person and a `FaceAct.express`, all over the entered posture.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hands, their shapes, places, movements and directions, the seconds of each sign and the cues are parameters. A place in the air is stated in the signer's own shoulder widths and forearms and a touched one is a region of the body, so the compiler finds both. The pose of a mirrored hand is the same one read for the other side. The base hand, the tap, the height of an arc and the sizes of the cues are authored choices in the exported preset `SIGNING`, which an author can replace. The middle of an arc is stated as halfway between its two places and raised, half its seconds before the end. An absent approach lasts as long as the signer's own reach.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `sign-phrase-standing` asks for the order of three signs, for two palms apart and ahead of the breastbone, for a fingertip on the chin that then goes ahead and for a tap on the other palm. `sign-phrase-seated` asks for a hand ahead of the breastbone, for raised shoulders and for a seated end. Neither has been played. The way back to rest, the nod, the shake and the tilt are not asked by a case; unit tests read when a nod and a tilt are declared. The declaration does not bound the hands to a volume in front of the signer, so an author who names a place outside it is not refused. The template knows no language and does not judge what a phrase says.
