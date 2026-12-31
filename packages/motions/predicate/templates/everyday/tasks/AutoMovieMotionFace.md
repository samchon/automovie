# src/templates/everyday/tasks/AutoMovieMotionFace.ts#AutoMovieMotionFace.present

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

What is held up is `AutoMovieMotionReach.bring` at a place or `AutoMovieMotionContact.rest` on the skin. Helping hands use `AutoMovieMotionContact.hold` and aims `AutoMovieMotionReach.look`. The work of a finger or a tool is `AutoMovieMotionContact.press`, `slide` or `drive`, or `AutoMovieMotionReach.repeat`, by the authored type.

`done` tells when one work is over, so that the next can count its wait from there. It selects a moment that the called primitive already has: `end`, or the last value of a drive whose contact stays closed. Without any work it is `shown`.

A sliding site is turned to face the surface by `AutoMovieMotionFrame.facing`. Everything shown stays until `leaves`, and the returns count from there.

In `src/templates/everyday/tasks/AutoMovieMotionFace.test.ts`, "a thing is brought, looked at, held by a second end, worked in turn and taken back" fails if a work does not wait for the end of the one before or if the thing moves before `leaves`. "present covers drives, repeats works, and stated stance" plays the other two types of work. "a thing is laid on a site and stays there until it leaves" fails if a laid thing is brought to a free place, or if an act without work adds time.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionFace.ts#AutoMovieMotionFace.strikeMatch

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The match goes along the box by `AutoMovieMotionContact.slide`. The hands that hold both, the way to what is lit and every return use `AutoMovieMotionReach.bring`, and shaking it out is `AutoMovieMotionPosture.layOver`.

`contact`, `struck`, `lit`, `leaves` and `out` count one after another by authored durations. The flame is no part of this act. `lit` only says when the match is at its target.

Without `shakes` the moment `out` falls on `leaves`, and no wave is stated. The path on the box, its pace and the shake are authored inputs.

In `src/templates/everyday/tasks/AutoMovieMotionFace.test.ts`, "a head is drawn along its strip, carried to its place, shaken there and taken back" fails if one of the six moments does not count from the one before, or if the match leaves the strip. "strikeMatch covers shakes: null and stated stance" fails if an absent shake adds time.

- satisfied: true
