# src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.eyes

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both eyes look at the target by one `AutoMovieMotionReach.look` each, with the same arrival and the same stay.

`attentionParts.look` supplies the eye of this body, its axis ahead, the angle of 1 degree within which it counts as looking there, and the two joints that may turn it. The target is named once for both eyes.

An approach or a rank goes to the primitive only where the author states it. The angle to the target is the measure of the public aim and is not computed here.

In `src/templates/interaction/social/AutoMovieMotionAttention.test.ts`, "both eyes point at the target within a degree, by their own joints, while the head stays" fails if an eye loses its target, tolerance, joints, rank or approach, or if a head is stated.

- satisfied: true

# src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.attend

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Eyes and head are three calls of `AutoMovieMotionReach.look`. Where the author names a carrier, such as the chest, `AutoMovieMotionTrail.trail` lets its twist and its flexion follow the head.

The eyes arrive first, and the head at `turned`, later by the authored `follows`. The head may miss by 15 degrees and moves by neck and head. How the turn is shared between eyes and head is left to the compiler.

Delay, factor and ramp of the carrier are authored and named once for both axes. A look without a stay is a wish at a moment, and the eyes then hold on until the head has come.

In `src/templates/interaction/social/AutoMovieMotionAttention.test.ts`, "the head follows the eyes, and a carrier trails the head about both axes" fails if the order, the tolerance of the head or an axis of the carrier is lost. "a glance ends as the head has followed" and "a simultaneous glance still points both eyes when there is no hold" fail if a look without a stay is dropped or let go early. In `AutoMovieMotionTrail.test.ts` beside it, "attend cascades eyes -> head -> upper carrier via type: lag only when carrier is requested" fails if a carrier is stated unasked.

- satisfied: true
