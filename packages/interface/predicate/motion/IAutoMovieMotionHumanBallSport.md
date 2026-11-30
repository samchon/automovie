# src/motion/IAutoMovieMotionHumanBallSport.ts#IAutoMovieMotionHumanBallSport.IDribble

## @evidence contracts/development/common.md#meaningful-documentation

The parameter record names the held ball, the dribbling hand and the number of bounces, each with its default, and the namespace states the carrier it rides, where the hand takes the ball back and that the push velocity is solved, not authored.

## @evidence contracts/development/design.md#principled-representation

A dribble is named as a player names it: the ball, the hand, how many bounces. The push velocity follows from where the hand takes the ball back and the ball's restitution (`AutoMovieMotionHumanCustody.launch` with a rebound aim), so a production never solves a bounce.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One required subject and two optional choices. The cadence and the hand's places are the law's cited ranges, and the carrier owns the travel.

# src/motion/IAutoMovieMotionHumanBallSport.ts#IAutoMovieMotionHumanBallSport.IDribble.ball

## @evidence contracts/development/common.md#meaningful-documentation

Names the portable sphere held in the dribbling hand as the dribble enters, which must declare a restitution.

# src/motion/IAutoMovieMotionHumanBallSport.ts#IAutoMovieMotionHumanBallSport.IDribble.hand

## @evidence contracts/development/common.md#meaningful-documentation

The hand that pushes and takes the ball back; right when absent.

# src/motion/IAutoMovieMotionHumanBallSport.ts#IAutoMovieMotionHumanBallSport.IDribble.count

## @evidence contracts/development/common.md#meaningful-documentation

The whole number of bounces, at least 1, four when absent; the hand holds the ball after the last.
