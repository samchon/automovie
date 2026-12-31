# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.blow

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`delivered` calls `AutoMovieMotionStrike.strike` for a bare limb and `AutoMovieMotionStrike.swing` when the author lists grips. Steps are an `AutoMovieMotionPassage.course`, and raised and returning ends are `AutoMovieMotionReach.bring`.

The empty or filled list of grips alone decides between the two primitives. The windup, delivery, finish, meeting law and speed pass through to the one that is called.

`turn`, `contact` and `finish` are its moments, and `end` comes with the last return. A blow that is called off keeps its course and its grips, since both stand outside the part that is cut.

In `src/templates/activity/striking/AutoMovieMotionStriking.test.ts`, "a balanced blow follows its approach and holds the tip in the plane of the post" fails if the approach or the hold is replaced on its way to `strike`. "blow covers held implement grips/holds and body goes course" fails if grips do not reach `swing`. "a drawn end calls off every blow and answer at one moment, and the steps and the grips go on" fails if the raised ends and the strike draw two ends, or if the course or the grips are cut.

- satisfied: true

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.guard

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Raised ends are `AutoMovieMotionReach.bring`, eyes and head `AutoMovieMotionReach.look`, the swaying guard `AutoMovieMotionPosture.layOver`, and steps an optional `AutoMovieMotionPassage.course`.

A raise that names `guard` arrives at the common `arrival`. Any other raise keeps its own authored time. All of them stay until `end`, or open when `lasts` is `null`.

A literal zero stay is passed on as zero, so a guard that is only shown for a moment is a wish at that moment. The function compares no distance to an opponent.

In `src/templates/activity/striking/AutoMovieMotionStriking.test.ts`, "on a guard with no dwell only the earlier hand stays up until the beat" fails if a zero stay becomes an interval or an earlier raise loses its time. "a guard draws its beat once and keeps an independent raise with identical settings separate" fails if raises that share the guard draw again. "a guard stays between an opponent that moves and what it guards" fails if the place is fixed at one reading of the opponent.

- satisfied: true

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.defend

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each answer is an `AutoMovieMotionReach.bring` that is there at `arrival` and stays until `leaves`. Evading steps are an `AutoMovieMotionPassage.course` from `read` on, and returns are further calls of `bring`.

`contact` is an input: the moment of the blow that is answered. The defence copies it and counts its own stay from there. It does not look for that moment.

Reaction time, arrival and stay are three authored durations in a row. A defence that comes too late for the contact stays declared as it is, for the compiler to report.

In `src/templates/activity/striking/AutoMovieMotionStriking.test.ts`, "a defence sets out after it has read the attack, is there when it comes, and goes back" fails if the three durations do not add up in their order or the stay is not counted from `contact`. "defend covers goes course and stated stance" fails if the steps begin before `read`.

- satisfied: true

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.exchange

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every turn of the exchange is one call of this namespace's `blow` and one of `defend` for each answer. There is no other statement than the clock that joins them.

`set0` counts from the begin, and a later turn from the contact before it, by the authored `when`. `contact0` and so on name the contacts of the blows, and each defence receives the one it answers.

The loop goes through the authored turns in order. The act ends with the last blow. One shared cut calls off every blow and every defence, each with its own supports.

In `src/templates/activity/striking/AutoMovieMotionStriking.test.ts`, "blows of an exchange follow the contact before, and each answer reads its own blow, bearing %s" fails if a turn counts from another moment than the contact before it, or if an answer reads another blow. "a drawn end calls off every blow and answer at one moment, and the steps and the grips go on" fails if one of them draws its own end.

- satisfied: true
