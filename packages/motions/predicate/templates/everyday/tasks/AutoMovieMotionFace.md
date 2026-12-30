# src/templates/everyday/tasks/AutoMovieMotionFace.ts#AutoMovieMotionFace.present

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

An open `Contact.drive` has no `end`. Referencing `works0/end` after a drive with `lasts: null` dropped the next work or `leaves`. `done` now refers to the last `value` of such a drive and leaves its grip open. `AutoMovieMotionFace.test.ts` has no confirmed result for this branch.

The `works` array supplies order. Each `starts` cue follows the preceding work’s completion cue by its own wait, even for equal waits. `leading` keeps the stance through `leaves` when presentation resolves to the start. In `AutoMovieMotionFace.test.ts`, compare the working point in the presented frame to 0.5% of the presented feature’s extent and any constrained rotation to 0.5°. The current no-work, delayed and interrupted presentations remain unverified.

`internal/statement/presented.ts` selects `Contact.rest` for a laid surface and `Reach.bring` for a placed frame. `worked` dispatches each authored entry to `Contact.press`, `Contact.slide`, `Contact.drive` or `Reach.repeat`. With no work, `shown` anchors the final stay. A finite last work supplies its own `end`. `returned` waits for every return arrival. The outstanding control changes one wait and checks that all helping contacts survive through the shifted release.

Composes showing the thing, helps and aims held until `leaves`, and the works in order, each starting its authored wait after the previous work's end, then the return. `shown`, `leaves` and the back end follow those instants. Places, aims, works, waits and durations are authored.

`AutoMovieMotionFace.test.ts` plays a thing brought, looked at, held by a second end, worked in turn and taken back, a thing laid on a site, `drives` and `repeats` works and a `stance` with compiled `bearings`. `AutoMovieMotionFace.manner.test.ts` varies when a placed thing is shown, how long it stays and the return through `checkVaried` (both seeds, fresh replay, two table rows), with a helping tip and a gaze target.

Earlier CI passed all 7 cases in the two cited Motions test files. The current revision remains unverified.

In an earlier run, the worked presentation passed. `AutoMovieMotionFace.test.ts` checks the ordered joins of both works through the return. The four arms include the helping tip and the aim. The varied presentation with the helping tip and gaze passed. Motions still needs a passing full suite.

`faceCases.ts` consumes the presentation for the phone, camera and lighter. The ordered works and return in the phone case must be checked with its staged gaze, alongside the helping tip in the varied case.

In `AutoMovieMotionFace.manner.test.ts`, the cut occurs while the tip approaches `shown`. The untouched presentation must reach its mark, stay there and return at the stated beats.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionFace.ts#AutoMovieMotionFace.strikeMatch

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`follows` fixes the slide and shake durations, while `comes` leaves approach, carry and burn on their declared clocks. An absent shake ties `out` to `leaves`. Check the tip against the local striking strip, within 0.5% of its reference length and 0.5° on constrained axes. `AutoMovieMotionFace.manner.test.ts` still needs to establish that the supporting hand releases at `struck` even when the carry changes.

`Contact.slide` receives the facing site and the interval from `contact` to `struck`. `brought` keeps the other frames until `struck`, then takes the working frame to `lit` through `leaves`. Only a supplied shake adds `Posture.layOver` until `out`. The returns share `out`, while `borne` keeps the stance through their latest arrival. The cut case still needs the last surface contact, tip position and rates across the transfer to the carry.

Composes the striking slide, the carry, the burn, the shake laid over it and the return on `contact`, `struck`, `lit`, `leaves` and `out`, each after the previous by an authored time. A `null` shake adds no time.

`AutoMovieMotionFace.test.ts` plays a head drawn along its strip, carried, shaken and taken back, and `shakes: null` with zero added time and a `stance` with compiled `bearings`. `AutoMovieMotionFace.manner.test.ts` varies the five durations through `checkVaried` with a second held end and a shake, and checks the strike, the burning place and the return.

Earlier CI passed all 7 cases in the two cited Motions test files. The current revision remains unverified.

In an earlier run, the strike, carry, shake and return passed. `assertActJoins` checks all six named instants and the arm's rates on each side of them. The shake ramp passed, and the varied second end and shake passed. Motions still needs a passing full suite.

In `faceCases.ts` the head strikes the strip after a 0.8 s approach. The stated 0.2 s strike and 0.8 s burn must remain distinct from the 0.5 s return while the hand carries the match.

In `AutoMovieMotionFace.manner.test.ts`, the cut between `contact` and `struck` checks the moving tip on the strip. The companion match must still finish its stroke and shake.

- satisfied: false
