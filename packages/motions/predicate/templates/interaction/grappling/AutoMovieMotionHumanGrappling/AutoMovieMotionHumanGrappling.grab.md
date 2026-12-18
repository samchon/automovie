# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.grab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes the touch template for a one-hand palm squeeze on a partner's collar, arm or clothing, fixing head count to one and the palm effector; the touch helper declares reach, closure/grip and return layers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `AutoMovieMotionHumanTouch.touch` with literal params (`effector: "palm"`, `kind: "squeeze"`, `count: 1`) and does no calculation; the Motion compiler solves the reach, palm contact and closing grip.
