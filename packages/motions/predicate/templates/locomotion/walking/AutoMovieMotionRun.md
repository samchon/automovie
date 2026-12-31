# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.run

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares a run from a stand with the strides of the author. Each stride has a place, a heading, the time on the ground and the time in the air. The result is one `AutoMovieMotionPassage.course`, and `runHelpers.parts` lists its beats and contacts.

A stride gives the beats `leaves`, `land` and, before the next one, `mid`. The feet take turns from `first`, so a loop over the authored list alternates the sides and looks for nothing. The time on the ground is split at `mid` by a declared factor of 0.5, and so is the time in the air when a sprint keeps its heels up and has a beat `air`. The flight has no height here, because the compiler finds it from the weight and the time.

Places stay frames. The first lean goes along the direction of the first stride through the public `along` shift, and a turned foothold is `carried` about the middle between the held soles. `sharedNumber` names the place of a stride, so its swing, its hips and its contact cannot draw apart. Hips and chest turn by a declared `sum` of the heading and the signed turn of the trunk.

All shapes of the run are inputs. `FORM` holds one set of values for a caller to pass and is never applied by itself. Fixed values are the spreads of `spreadsOf` and the holds of `foothold`.

`runWay.ts` runs with it. Earlier CI failed both sprints and both varied leans with support and acceleration errors, which are open in Kinematics. `AutoMovieMotionRun.test.ts` reads two headings from tables on both leads and expects each under one name, with the turn of the trunk added on the side of the lead. The cases have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.runAndStop

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares the same run with a stop behind its last stride. The beats, contacts and balance of `halted` are appended to those of `run` in one `AutoMovieMotionPassage.course`, so the stop has no clock of its own.

The author gives the three durations and the height of the hips in `halt`. `slows` brings the passing foot forward, `closes` sets it down beside the last foothold and `stands` straightens the body and starts the balance. The closing foot uses the place and heading of the last stride under the same names, so both feet stand on one drawn foothold.

On a run with raised heels the pads keep their contact and the heels join at `stands`. That is a choice between two names by the authored `heels`. Only arms that swung in the last stride come back to hang. `HALT` is data for a caller, like `FORM`.

Contacts of the stop begin at beats of the stop. A cut before `closes` therefore ends the act without that foot, and nothing here moves a time to repair it.

`runWay.ts` stops with it. Earlier CI exceeded the acceleration limit of the left lower leg at 0.733934 s in the stop after one stride and did not finish the stop after three without a ground body. Both are open in Kinematics. `AutoMovieMotionRun.test.ts` draws the last stride and the form on both leads and expects one name for each in the flight, the landing and the stop. The cases have not run on this revision, and independent review is outstanding.

- satisfied: true
