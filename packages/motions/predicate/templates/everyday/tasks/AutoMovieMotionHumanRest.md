# src/templates/everyday/tasks/AutoMovieMotionHumanRest.ts#AutoMovieMotionHumanRest.rest

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One or two `Reach` arms bring the asked surface of each hand to its place over the entered support. Each named place is a record of a goal, an elbow and what the fingers do, and a place of the author's own is one more such record. Two hands arrive together on the longer of their ways.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every named place is a region or a named frame, with half shares that set palms side by side. Any other place is a frame target of the author's: a region of any body, or a site of a prop. The ways are timed by the travel of the reach that the compiler measures, or by the author's seconds. The hold is split between closing and resting by a declared length.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Seven cases name a place for each hand: `rest-pocket-and-side`, `rest-hip-and-pocket`, `rest-crossed`, `rest-clasped-front`, `rest-clasped-behind`, `rest-behind-head` and `rest-chin-on-fist`. They ask for each palm or hand back on that place from `placed` to the end, for a free hand that stays, for fingers that close round the crossed arms, for elbows on the outside and for soles that stay. Three cases state places of their own: `rest-palm-on-table`, `rest-hand-on-friend` for a friend's near shoulder, and `rest-seated-hands-on-lap`, which also asks for the stated seconds of the way and a seated end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanRest.ts#AutoMovieMotionHumanRest.crossedArms

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared stance lays two beats of a hand phrase: the under hand tucks in and the top hand closes over it. The top arm states that its forearm rests on the other forearm, and it comes away first on the way back. Bearing, shiver and feet play on the same clock.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A fold is a pair of body regions chosen by name, and the arm on top decides which side gets which. The order of the arms is the order of the beats. Where the forearms lie is left to the compiler.

The rate of a swing is counted out over the author's own seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`rest-crossed-arms-defensive`, `rest-crossed-arms-confident` and `rest-crossed-arms-cold` fold the arms with either arm on top. They ask for the under palm in place from `tucked` to `uncrossed`, the top palm from `stroke` to `strokeLeave`, the top forearm on the far side of the other from the body, and in the cold for a chest that shakes to both sides.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanRest.ts#AutoMovieMotionHumanRest.handsOnHips

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both palms come to the hips in one touching beat with a bend of each elbow out to the side. The lean, the sigh or the heavy breath and a jut of the hip are the stance's own body, swings and footwork weight.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place is the hip's skin with an outward normal, and the way the thumbs point picks fingers ahead or back. The elbows are pointed by the author's two shares of the upper arm.

The rate of a swing is counted out over the author's own seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Four cases `rest-hands-on-hips-*` ask for both palms on the hips, each elbow farther out than its hand and the fingers opposite the thumbs. One keeps the hands to the end. One juts the hip and sighs once, and one hangs ahead of the hips and heaves three times in four seconds.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanRest.ts#AutoMovieMotionHumanRest.boastAkimbo

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the same pair of hands on the hips as `handsOnHips`, with a required step of the stance. `Base.footwork` loads the other foot, sets one foot out as the hands arrive and brings it back at the end.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The step's width is an authored share of the shoulders beside the entered sole. The chest, the chin and the grin are authored angles and a constant face.

The rate of a swing is counted out over the author's own seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`rest-boast-akimbo` asks for a left foot at least ten centimetres farther out from `stroke`, bearing soles that do not slide, a foot back in its place at the end, palms on the hips and the authored lift of chest and chin.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanRest.ts#AutoMovieMotionHumanRest.handsBehindBack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Beats of the hand phrase pass both hands beside and behind the hips, then lay the inner hand on the small of the back and the outer one on its wrist or in its palm. `Hand.close` grips the wrist while the hands are joined.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The way round the hips is one place for each hand, a parameter with its default in `PLACES`, passed on both ways in the author's seconds. The other places are regions of the body named by side.

The rate of a swing is counted out over the author's own seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`rest-hands-behind-back-promenade` and `rest-hands-behind-back-parade` ask for both palms outside and behind the hips on the way round, the inner hand on the small of the back, the outer one on the wrist with closed fingers or in the palm, a head that turns to both sides on the stroll, and wider feet on parade.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanRest.ts#AutoMovieMotionHumanRest.claspedHandsFront

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One beat puts the under hand before the body and the upper palm on its back. A rub of the thumb is one more swing of the stance beside those the author gives.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each height is a constant place from the abdomen. The upper hand follows the back of the lower one as the compiler finds it, and the rub's degrees and rate are authored.

The rate of a swing is counted out over the author's own seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`rest-clasped-hands-front-formal` and `rest-clasped-hands-front-nervous` ask for the upper palm on the back of the lower hand at the asked height, still hands in the formal manner and five rubs of the thumb in three seconds in the nervous one.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
