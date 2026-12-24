# src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.rockPaperScissors

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`signRound` writes the beats of the round, and `handPhrase` turns them into one `Reach.arm` with a goal at each place of the fist and one `Hand.sequence` from the fist to the sign. An open palm under the fist is a hand of the same phrase.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the sign, the number of pumps, the raised and the lowered place and the seconds of each way are the author's. Without own finger shapes the hand shows those of the package's table, and each sign has its own turn of the palm. The function repeats the two ways of a pump and names their instants. Another gesture takes over from the way back only when the author gives the seconds for it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three `play-rock-paper-scissors-*` cases ask for a palm that goes down and up by 8 cm in each of three pumps, for four fingers curled in the fist, for the fingers that each sign opens and those it keeps closed from `reveal` to `revealLeave`, for both players to reveal together, for planted feet and for the right hand back where it began. The tests beside the file ask for the author's number of pumps, seconds and finger shapes.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.movePiece

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A piece is one `Grip.on` whose stages bring its base over the squares and whose end is a rest on the second one. The captured piece goes the same way before it, and the clock is a row of one key for `Hand.pressSites`. What the eyes and the trunk do meanwhile comes from `besides`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The squares are the author's targets, and the height a piece is lifted to is a number the author gives, not one found from the pieces between them. The eyes stay free unless the author sends them somewhere. The function puts that height over each square and orders the capture, the move and the clock.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`game-chess-capture` asks for both pieces to rise 79 mm on one spot before they cross the board, for the foot of the carried one to pass over a pawn beside its way, for the piece on its new square to the end, for the captured one beside the board, for the fingertip on the clock and for eyes on the square. The tests beside the file compare a move with and without a capture and a clock.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.rollDice

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Dice leave the hand by `Custody.prepareLaunch`, one for each die, and the first one's swing begins with the stroke that shakes them. `Hand.shape` opens the hand behind them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The speed of each die as it leaves, the two places of the shake, their number, the place of the throw and the seconds are given. The table `DICE` has authored places and seconds for one roll. The compiler carries a die after it has left the hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`game-roll-dice` asks for a closed hand that goes down for each shake, for two dice that are held until the throw, go down with the hand and ahead after it, and lie 5 cm apart then. The test beside the file asks that both leave at one instant.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.riffleShuffle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The cut of the deck is a joint of the prop, moved by `Mechanism.drive` with a `Grip.on` that goes along, and the other half is held by a `Grip.on` of its own. The thumbs are contacts of `Hand.sequence` with the two corners, and the rest of the body comes from `besides`. The cards themselves neither bend nor run into one another: the thumbs go down along corners that stay flat, and the upper half slides back over the lower one. The member `corners` in the source carries the tag for cards that bend and interleave under a load, which replace that slide.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand that draws, the travel of the cut, the corners, the number of times, what the eyes are on and the seconds come from the author, and `SHUFFLES` has chosen numbers for the cut and the seconds. The function repeats the round and names its instants.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`game-riffle-shuffle` asks for the upper half drawn off by the stated cut and home again twice, for both hands on their halves, and for each thumb pad 1 cm up at its corner after the cut and down at the table after the run. That the cards of the two halves lie between one another is not asked, because no part of the deck shows it. A deck of single cards and a promise about their order would.

- satisfied: false

# src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.overhandShuffle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The packets are travels of one joint of the deck, moved by `Mechanism.drive` with a `Grip.on` that goes along. The hand that holds the deck keeps it in its place by a goal of `Reach.arm`, and the rest of the body comes from `besides`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each packet is a number in the author's list, and the deck stands closed between two of them. The place of the deck, what the eyes are on and the seconds are given, and `SHUFFLES` has chosen numbers for five packets.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`game-overhand-shuffle` asks for each packet to come up off the lower half by its own number, for the drawing hand on the upper half meanwhile, for a deck that never leaves the hands and for eyes on it. The test beside the file compares the travels with the author's list.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.squareDeck

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Custody.share` carries the deck between both hands through the author's attitudes, and the rest of the body comes from `besides`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The deck lying, over the table and with its edge on it are three targets of the author, as are the half and the place each hand holds, the number of taps, what the eyes are on and the seconds. The function repeats the tap and names its instants.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`game-square-deck` asks for two taps of 39 mm that end at one place, for both hands on the deck at each, for a deck that lies where it lay, for hands that have left it and for eyes on it. The tests beside the file compare the path, the hands of whoever sits across, and eyes that are sent somewhere with eyes that are not.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.fanCards

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The hand that holds the cards brings them by a goal of `Reach.arm`. The fan is a joint of the prop, moved by `Mechanism.drive` with a `Grip.on` that goes along. A card out of the fan is one `Grip.on` that ends in a rest, and the rest of the body comes from `besides`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place of the cards, the angle of the fan, where a card is clear and where it is laid, and every second come from the author. The function orders the raise, the fan, the thought and the draw.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`game-play-from-fan` asks for a fan that opens, for a card in it whose printed face looks to the player and whose back to the one across, for that card to rise out of the fan while the others stay and to lie on the table to the end, and for a head turned to the cards. The test beside the file asks for a hand of cards that is only fanned and lowered.

- satisfied: true
