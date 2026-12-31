# src/templates/gym/AutoMovieArchetypeExerciseMat.ts#AutoMovieArchetypeExerciseMat.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareExerciseMatPart.ts#declareExerciseMatPart`. That helper selects defaults from `EXERCISE_MAT_SIZES[kind][size]` and `EXERCISE_MAT_LOOKS[kind]`, computes only symbolic `MEASURE.times(0.5, ...)` radii/offsets, and emits one `mat` body via `declareStandingBodies` with `{ type: "measured", kg: massKg }`: laid flat (`rolled === undefined`) as a `box` with `top` rectangle site and `dressOf(TRAINING_DRESSES.exerciseMat, "mat")`, or rolled (`rolled !== undefined`) as a hollow/solid `roundRod` oriented by `PART_FRAMES.Y_TO_POS_X_ROLL` with `roll` span site and `dressOf(TRAINING_DRESSES.rolledMat, "mat")`. An authored `pressed` value passes unchanged into `rig.materials`. No mass, compression or geometry calculation executes locally; `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics` evaluate the solid, sites and material response.

- satisfied: true
