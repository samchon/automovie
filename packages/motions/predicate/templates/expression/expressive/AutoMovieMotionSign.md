# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.give

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`give` returns one act that gives the sign and goes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It fills `count`, `cycle`, `keep` and `back` when the sign states none, rounds half cycles and chooses between cycles and strokes itself (`AutoMovieMotionSign.ts:245-246`, `356-361`). Required: state these in the sign or take them from the author.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSign.test.ts:91-212` mostly reads the returned statements and plays `nod` alone; hand signs, `both`, `toward` and `stood` are not played. Required: play them through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.phrase

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`phrase` returns one act of signs in turn and the way home.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It applies the same default times and the same choice between cycles and strokes (`AutoMovieMotionSign.ts:245-246`, `356-361`). Required: state them in the signs.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `phrase`; only the staged cases use it. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.point

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`point` returns one act that points with the hand, looks along it and goes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It chooses the index, 0.5 s to arrive, stay and go back and the tolerances of 3 and 45 degrees (`AutoMovieMotionSign.ts:149-158`). Required: take them from the author.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSign.test.ts:88-108` reads the returned statements and never plays them. Required: play each way of pointing through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.size

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`size` returns one act that shows a length between both palms and goes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It chooses flat hands, 0.5 s for each part, 0.4 s between two sizes and the place of the palms before the chest (`AutoMovieMotionSign.ts:179-190`). Required: take these from the author.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `size`. Required: play it through the SDK and check the distance between the palms. The suite was not run in this review.

- satisfied: false
