# src/primitives/human/authoring/state/AutoMovieMotionHumanDialogueState.ts#AutoMovieMotionHumanDialogueState.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The turns and the way back go to `attitudes`, which returns one clock and, on it, arm goals, digit keys, added angles, leans, looks, repeated swings and one keyed face. The outcome is a body that passes from one conversational attitude into the next. The compiler solves the arms, blends the angles between the instants and turns the head toward a target.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The helper gives every operation the names of its instants: an attitude sets in as the one before leaves, and a hand comes down where a turn leaves it out. It groups hands that go down together and lists the face keys in order. No angle, place or second is worked out; `ROLES` holds authored choices that a caller spreads into a turn.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanDialogueState.test.ts` plays listening, thinking and speaking on a medium and a small body, twice each. It asks for the order of the turns, the half second between two of them, the index finger on the chin through the thought and away from it afterwards, the head turned and turned back, the brows and the lips of each role, and soles that stay. A hand sent six forearms ahead must be refused on `target`. `attitudes.test.ts` checks which hand stays up over which turns, the one face and the instants of the cross-fades.
