# src/templates/gym/AutoMovieArchetypeExerciseBike.ts#AutoMovieArchetypeExerciseBike.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareExerciseBikePart.ts#declareExerciseBikePart`. That helper fills omitted defaults from `EXERCISE_BIKE_REFERENCE` and `TRAINING_COLORS.exerciseBike`, and emits the stationary bike through `declareStandingBodies`: floor `base`, solid or hollow `seatPost` and `stem` (switched by `saddleSlide?.rise` / `barSlide?.rise`), `downTube` or optional geared `flywheel` frame stays (`strutBetween`) with a follower `flywheel` hinge coupled to `crank` via `followingJoint("flywheel", "crank", flywheel.ratio)`, optional `saddleRise`/`saddleShift` and `barRise`/`barShift` slides, `crank` endless hinge carrying `pedal-left` and `pedal-right` follower hinges coupled at `-1`, `seat`/`leftGrip`/`rightGrip`/`leftPedal`/`rightPedal` sites, `dressOf(TRAINING_DRESSES.exerciseBike, ...)` drawings, `declareMirrorSymmetry` with `CRANK_OFFSETS`, and `totalKg: massKg`. All authored dimensions, masses and ratios pass as literals or symbolic `MEASURE` expressions; no kinematic solving, gear evaluation or mass distribution runs locally. `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics` evaluate coupled joints, tubes, sites and allocated mass.

- satisfied: true
