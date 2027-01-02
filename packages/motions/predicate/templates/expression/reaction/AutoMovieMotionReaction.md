# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.give

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`give` accepts either a caller-authored `IGiving` record or a named dimensionless leg-share and joint-angle recipe from `GIVINGS` in `src/internal/reaction/GIVINGS.ts`. All displacement, sink, lean and bend/face weights are named once via `sharedNumber` and scaled symbolically with `sum` and `sized.place(limbsOf(body).legSpan, ...)` against the authored `way` and `share` inputs without local JS arithmetic. It composes public `AutoMovieMotionPassage.course` (omitting `balanced`), optional `AutoMovieMotionPosture.play` (omitted when `shown` is empty) and optional `AutoMovieMotionSign.give` (omitted when `hands` is absent) on one clock, with no force or balance simulation.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.stagger

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`stagger` builds one public `AutoMovieMotionPassage.course` over the authored steps, `tips`, `swings`, `settles`, `opening` supports and `tipShare`. It keeps each foot's previous authored distance and declares the swing midpoint through symbolic `sum` factors (`0.5`) with `sized.place` and `sized.times` and `sharedNumber` draw names. Supports and landings are authored contacts; hips and trunk placement uses public `hipsOver` and `trunkAt` at the landing and stand beats, with `footRaised` for swings. No balance or support measure is emitted (the helper does not pass a `balanced` list to the course), and the template performs no numeric evaluation, contact search or interpolation. The compiler reads the course through `readStaging` and Kinematics resolves contacts and goals in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.fall

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`fall` composes one public `AutoMovieMotionPassage.course` from the caller's discriminated `IBackFall | IFrontFall` input (`onto: "back" | "front"`), authored beat timings, leans, bends and leg-share places (`seat`, `kneeAhead`, `palmOut`, `palmAhead`), omitting `balanced` so no balance or gravity simulation is emitted. For `"back"`, `floorWays` receives the caller's `sharedNumber("@Passage/seat", props.seat)` as the only form quantity read by `ways.sitting()` and `ways.lying()`; for `"front"`, `ways.flat()` reads no `FORM` field and knee/palm contacts use `sized.of`/`sized.place` over `limbsOf(body).legSpan` with the caller's shared inputs. No local arithmetic or physics solving occurs.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

