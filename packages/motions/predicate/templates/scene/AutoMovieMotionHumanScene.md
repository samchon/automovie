# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.mountedPropDisplay

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A sit where the rider mounts, a `Base.ride` with a `Grip.on` for each hand that holds the carrier and the prop cue laid over the ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The carrier with its seat, footrests and grips, the ride's length, the mount, the display and the cue are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `scene-mounted-prop-display` asks for `accent` before `restore`, for the right hand's grip on the prop at both and for the left hand on the carrier at `accent`. It uses no outside cue.

# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.propCueResponse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The prop cue on one track and a walk, a reaction or a fall on the other, started at the cue's `accent`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The display, the anchor and the response with its own values are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `scene-prop-cue-fall` asks for `accent` before `restore`, for a prop that moves until the accent and for the other's hips lower after it. The walk and the reaction have no case; the test beside the file asks that the listener reacts to this accent.

# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.lookBack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A glance over the shoulder alone, laid over a walk or a run, or followed by a turn in place and a look.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The gaze, the travel, the turn, the later look and the trigger are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `scene-look-back-planted` asks for both eyes on the point behind and for planted feet once the look has settled. The looks while travelling and before a turn have no case.

# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.clearMug

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A pick-up, a walk where it is stated and a set-down into a receptacle or onto a mark.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The mug, its handle, the hand, the lift, the walk, the place and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `scene-clear-mug` asks that the handle ends 0.2 m from where it began and that the hand has let go. The walk and the receptacle have no case.

# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.respond

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A stand, a look at the speaker's face, or that look and a nod, started by the cue.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The speaker, the cue, the kind of response and its lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `scene-respond-look` asks for both eyes on the speaker's nose bridge and for planted feet, and `scene-respond-still` for a head that does not move and planted feet. The nod has no case.

# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.dogPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An approach to the dog's named site, started by the cue, and a pat of that site where a touch is asked.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The dog, the site, the cue, the gap and the pat are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `scene-dog-partner-touch` asks that the partner has walked at least half a metre and that the right palm is on the site when the hand arrives. The dog stands still in it, and the approach without a touch has no case.
