# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.show

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The face and the turns of the head are one `AutoMovieMotionPosture.play`, a slower part such as the shoulders a second one. Blinks are this namespace's `blink`, and the gaze is `AutoMovieMotionAttention.eyes`.

A name selects authored weights. Each weight is declared as a sum with the common intensity as its factor, and a turn of the head keeps its stated value. `expressionKeys` writes four keys: rest, full, full and rest, at `begin`, `shown`, `leaves` and `gone`.

The slower part begins and arrives later by the authored `lag` and is at rest later by the authored `linger`. Each is 0 when absent. Parts that are not given leave their call out. The lids and the mouth are not adjusted to each other here.

In `src/templates/expression/expressive/AutoMovieMotionExpression.test.ts`, "the share of a face that shows stays a declared factor, and joints are not scaled" fails if the template multiplies a weight itself or scales a turn. "a face comes, stays and goes, and what follows it lags behind it and lingers after it" fails if `lag` or `linger` reaches the wrong key. "blinks start within the hold, and the eyes are on their target until the face leaves" fails if a part that is not given is stated.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.blink

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Blinking is one `AutoMovieMotionPosture.groove` with four keys for both lids: open, shut, shut and open.

Closing, dwell, opening and gap are four authored durations. The keys declare their running sums, and the pass declares the total as its preferred period unless the author gives another. These sums are public number nodes that the staging reader resolves, so a drawn duration is one value everywhere.

The lids are open from the last key to the end of the pass. The number of passes is authored.

In `src/templates/expression/expressive/AutoMovieMotionExpression.test.ts`, "both lids close, stay shut and open once in a pass, whose rest is the gap to the next blink" fails if a key misses its running sum or the gap falls out of the pass. "the blink clock takes one draw and leaves the lid proportions unchanged" fails if an authored period changes the keys.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.play

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Authored faces in a row become one `AutoMovieMotionPosture.play`. The function only changes the way in which a value names its channel.

`valuesOf` splits a name such as `head.twist` into the part of this body and its axis, and copies the value. The time of each key, the pace, the tolerance and the rank pass through.

A channel that a key leaves out is not filled in. The primitive joins it across that key as it does for any other posture.

In `src/templates/expression/expressive/AutoMovieMotionExpression.test.ts`, "stated postures come in order on the channels and joints of the rig, and nothing is added to them" fails if a left-out channel is filled in or a name keeps its spelling on a renamed rig. "posture symmetry, rank and joint tolerance belong to the played keys only when stated" fails if an option gets a default here.

- satisfied: true
