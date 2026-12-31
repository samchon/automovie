# src/templates/gym/AutoMovieArchetypeRhythmicBall.ts#AutoMovieArchetypeRhythmicBall.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareRhythmicBallPart.ts#declareRhythmicBallPart`. That helper defaults `diameter` to the symbolic `bandMiddle(RHYTHMIC_BALL_BANDS.diameter)`, `color` to `TRAINING_COLORS.rhythmicBall.ball`, and `drawing` (when `squeeze` is absent) to `dressOf(EXERCISE_BALL_DRESSES.air, "ball")`, then forwards authored `diameter`, `massKg`, `material`, `color`, `drawing`, optional `squeeze` (`yields`), restitution/rolling traits and the `push` point site (`PART_FRAMES.Y_TO_NEG_Y`) to `declareRestingBall` with `shape: "sphere"` and `hollow: true`, setting `flight.restitution = { type: "rebound", drop, rise }` when `rebound` is provided without explicit `restitution`. No shell mass, radius or rebound calculation executes locally; `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics` evaluate the hollow sphere, squeeze yield, sites, mass and material response.

- satisfied: true
