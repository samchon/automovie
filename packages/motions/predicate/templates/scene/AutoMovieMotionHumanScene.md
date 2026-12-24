# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.mountedPropDisplay

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A sit where the rider mounts, a `Base.ride` with a `Grip.on` for each hand that holds the carrier and the prop cue laid over the ride.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The carrier with its seat, footrests and grips, whether the body sits astride or as on a chair, the ride's length, the mount, the display and the cue are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `scene-mounted-prop-display` asks for the cup at its stated pose from `accent` to `restore`, for the right hand's grip on it and for the left hand on the motorcycle all that while. `-cued` asks besides that the accent comes at the second of the cue, and `scene-seated-prop-display` asks for the same in a wheelchair, for the seat on it and for a performer who stays seated.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.propCueResponse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The prop cue on one track and a walk, a reaction or a fall on the other, started at the cue's `accent`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The display, the anchor and the response with its own values are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `scene-prop-cue-fall`, `-exit` and `-react` ask for a cup that starts away from its stated pose, stands there from `accent` to `restore` and ends where it was held, and for an answer that starts on the accent and moves nobody before it. The first asks for hips, chest and head on the floor at the end, the second for the mark the other walks to, the third for both eyes on the cup. The test beside the file asks that the listener waits for this accent.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.lookBack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A glance over the shoulder alone, laid over a walk or a run, or followed by a turn in place and a look.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The gaze, the travel, the turn, the later look and the trigger are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `scene-look-back-planted` asks for both eyes on the point behind and for planted feet once the look has settled. `-walk` and `-run` ask for both eyes on a point beside the way, for hips that go on at the stated pace during the look and for the end of the way. `-turn` asks for the eyes on the point behind, for a body turned round afterwards and for the eyes on the same point again.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.clearAway

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A pick-up, a walk where it is stated and a set-down into a receptacle or onto a mark.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The prop, its handle, the hand, the lift, the walk, the place and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `scene-clear-away` asks that the handle ends 0.2 m from where it began and that the hand has let go. `-receptacle` asks for the cup in the hand all through the walk, for the end of the walk, for the cup on the top of a plinth and for an open hand. The test beside the file asks for the order of the three actions.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.respond

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A stand, a look at the speaker's face, or that look and a nod, started by the cue.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The speaker, the cue, the kind of response and its lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `scene-respond-look` asks for both eyes on the speaker's nose bridge and for planted feet, and `scene-respond-still` for a head that does not move and planted feet. `scene-respond-acknowledge` asks for the eyes first and then for every nod by its stated degrees.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.approachOnCue

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An approach to the named site of a prop, an animal or a machine, started by the cue, and a pat of that site where a touch is asked.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The prop, the site, the cue, the gap and the pat are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `scene-dog-partner-touch` asks for a start on the cue, for a stop the stated gap before a dog's site, for the right palm on that site when the hand arrives and for one touch a pat. `-stand` asks for the same stop and for hands that leave the dog alone. The dog stands still in both. The test beside the file asks that only the approach waits for the cue.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
