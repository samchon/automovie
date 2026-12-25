# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.bar

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`bar` returns one join of two frames, not an action (`AutoMovieMotionGrip.ts:77`). Required: move it out of the published motion templates or let it declare the whole action.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The default `hold` and the tolerances of `FREE` and `HOLDS` (`AutoMovieMotionGrip.ts:281-282`) are numbers chosen for a hand. Required: take them as inputs or cite their source as inputs of the body.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `bar`; only the staged cases use it through `barGrip.ts`. Required: play its options through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.barTouch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`barTouch` returns one contact of a course, not an action (`AutoMovieMotionGrip.ts:82`). Required: move it out of the published motion templates or let it declare the whole action.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It applies the same local `hold` default and tolerances (`AutoMovieMotionGrip.ts:83`, `281-282`). Required: take them as inputs.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `barTouch`. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.thin

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`thin` returns one join, not an action (`AutoMovieMotionGrip.ts:108`). Required: move it out of the published motion templates or let it declare the whole action.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Its default `before` is the pad proportion of a human hand (`AutoMovieMotionGrip.ts:118`). Required: take the place from a site of the body.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `thin`. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.pads

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`pads` returns one shift, not an action (`AutoMovieMotionGrip.ts:117`). Required: move it out of the published motion templates.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The shares 0.4 and 0.72 of the palm-to-index length describe one hand shape of a person (`AutoMovieMotionGrip.ts:118`). Required: take the place from a declared site of the rig.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `pads`. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.bends

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`bends` returns a list of bends, not an action (`AutoMovieMotionGrip.ts:131`). Required: move it out of the published motion templates.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every bend carries a fixed `spread: 3` and the joints of a human hand are assumed (`AutoMovieMotionGrip.ts:133-134`). Required: take the tolerance and the joints from the author or the rig.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `bends`. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.shape

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`shape` returns a list of bends, not an action (`AutoMovieMotionGrip.ts:143`). Required: move it out of the published motion templates.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It reads the hand shapes of `FINGERS`, a table of human joint angles, with the fixed `spread` of `bends` (`AutoMovieMotionGrip.ts:144`). Required: take the shape as an input of the body.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `shape`. Required: play each shape through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.closes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`closes` returns a grasp for another act, not an action (`AutoMovieMotionGrip.ts:204`). Required: let a public act take it, or move it out of the published motion templates.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It chooses `open`, `depth`, `spread`, `begins` and `solid` when the author states none (`AutoMovieMotionGrip.ts:204`). Required: take these as inputs; physical tolerances belong to the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionGrip.test.ts:28-49` observes that every digit touches a ball with the default options; `digits`, `open`, `later`, `depth`, `spread`, `begins` and `solid` are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.placeFor

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`placeFor` returns one frame offset, not an action (`AutoMovieMotionGrip.ts:237`). Required: move it out of the published motion templates.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It falls back to the link `chest` and the palm when the author names none, and assumes the axes of a human hand (`AutoMovieMotionGrip.ts:237-246`). Required: state the frame and surface as inputs of the body.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `placeFor`. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.arm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`arm` returns a length, not an action (`AutoMovieMotionGrip.ts:250`). Required: move it out of the published motion templates.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It only names a share of the span from shoulder to palm, which the compiler measures on the rig.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `arm`. Required: play a place counted in it through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.home

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`home` returns one place, not an action (`AutoMovieMotionGrip.ts:264`). Required: let a public act take it, or move it out of the published motion templates.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It states the palm and the frame it held at the authored moment with the authored seconds.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `home`. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false
