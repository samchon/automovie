# src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.rockPaperScissors

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Pose.keys` of the forearm for the pumps and one `Hand.sequence` from the fist to the sign, over the entered body.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the sign, the beat, the rise, the hold, the recovery and the two elbow angles are parameters. The author may give the fist and the finger shapes of the signs; without them they are those of the package's table of signs. The template adds the pump angle to the ready angle and writes three pumps.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three `play-rock-paper-scissors-*` cases ask for `reveal` before `relax`, for both players to reveal together, for planted feet and for the right hand back where it began. The shown shape is not asked of the played hand. The tests beside the file ask for the fist through three pumps, for the author's sign after them, and for which fingers of each built-in sign are bent.

# src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.boardGameMove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A piece is one `Grip.on` whose stages bring its base over the squares and whose end is a rest on the second one. The captured piece goes the same way before it, and the clock is a row of one key for `Hand.pressSites`. Dice leave the hand by `Custody.prepareLaunch`, one for each die, and the first one's swing begins with the stroke that shakes them. The eyes go to the target square through `Look.at`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The squares are the author's targets, and the height a piece is lifted to is a number the author gives, not one found from the pieces between them. The speed of each die as it leaves is given too. The table `DICE` has authored places and seconds for one roll. The compiler carries a die after it has left the hand.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `game-chess-capture` asks for both pieces to rise 79 mm on one spot before they cross the board, for the piece on its new square to the end, for the captured one beside the board and for the fingertip on the clock. `game-roll-die` asks for one die that goes down with the hand and ahead after it. Neither has been played. That a carried piece clears the others is not asked, and two dice are only in the test beside the file.

# src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.shuffleAndFanCards

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The cut of a deck and the fan of a hand of cards are joints of the props, moved by `Mechanism.drive` with a `Grip.on` that goes along. Thumbs in a riffle are keys of `Hand.sequence`. A deck is squared by `Custody.share` between both hands, and a card out of the fan is one `Grip.on` that ends in a rest. The hand that holds the cards brings them by a goal of `Reach.arm`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every travel, angle, place, count and second comes from the author, and the exported table `SHUFFLES` has chosen numbers for the two shuffles. Each packet of an overhand shuffle is a number in a list, and the deck stands closed between two of them. How single cards run into each other is not declared, because the deck has one joint for its upper half.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Four cases are written and none has been played. `game-riffle-shuffle` asks for the upper half drawn off by the stated cut and home again twice over a lower half that stays, `game-overhand-shuffle` for each packet to come up by its own number, `game-square-deck` for two taps of 39 mm and a deck that lies where it lay, and `game-play-from-fan` for a fan that opens, a card that rises out of it and lies on the table, and a head turned to the cards. That a partner cannot see the faces is not asked.
