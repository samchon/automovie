# src/templates/gym/AutoMovieArchetypeExerciseBall.ts#AutoMovieArchetypeExerciseBall.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareExerciseBallPart.ts#declareExerciseBallPart`. That helper passes authored `fill`, `diameter`, `massKg`, `material`, `color`, `squeeze`, `drawing`, restitution/rolling traits and symbolic `leftGrip`/`rightGrip`/`top`/`seat` sites (using `frontEdgeSeat` and `declareMirrorSymmetry`) into `declareRestingBall`, which emits one `ball` body via `declareStandingBodies` with a hollow or solid `sphere` and optional `rig.materials` entry. When `drawing` is omitted and `squeeze` is absent it selects `dressOf(EXERCISE_BALL_DRESSES[fill], "ball")`; when `squeeze` is supplied without `drawing` it leaves `drawing` undefined. When `traits.restitution` is undefined and `rebound` is provided, it attaches the symbolic `flight: { restitution: { type: "rebound", drop, rise } }` declaration without evaluating a square root locally. `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics` evaluate sphere geometry, squeeze yield, rebound restitution, sites and mirror symmetry.

- satisfied: true
