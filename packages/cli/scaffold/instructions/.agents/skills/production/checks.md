# Production checks

Encode the commission's acceptance criteria, and nothing else, as required checks. In `src/executable/check.ts`, export typed `IAutoMovieProductionCheck` targets from `@automovie/interface` as the default, each with its expectation, its scope of participant, effector, prop and interval, and its measured result. List the required IDs under `required[stage]`.

Import the measuring code statically from the check module and name that module as the check's `source`. List every other file the result depends on in `inputs`, one by one.

<!-- @reference `AutoMovieHostProduction.ICheckKind` in `@automovie/host`. -->

When no installed kind can judge a result, such as a printed schedule, export `kinds` from the check module with a list of `AutoMovieHostProduction.ICheckKind`.

## First check

As soon as the first staged passage lets a check measure something, run it with `pnpm run check --subject <name> --only <check> --run`.

When what it measures is missing, throw an error that names it instead of returning a number. When several conditions form one criterion, require them on the same effector at the same played occurrence. Locate an interrupted action from what played, not from its planned time.

## Headless camera checks

<!-- @reference `IAutoMovieProductionCheckValidation` and `IAutoMovieResult` in `@automovie/interface`; `AutoMovieRenderInspectionCamera.precheckFilm` and `IAutoMovieRenderFilmProduction.inspectionCamera` in `@automovie/render`. -->

Sample the delivery camera before opening the renderer: declare the subjects it must show in the film's `inspectionCamera` reader, and call `AutoMovieRenderInspectionCamera.precheckFilm(name, film)` from a `kind: "validate"` check. If the film and renderer load separate copies of Three.js, pass the film's namespace as `{ three: THREE }` and include the lockfile in the check's `inputs`. Confirm unmeasured subjects in the rendered view.

## Acting rhythm checks

<!-- @reference `IAutoMovieCompilerMotionAudit.humanVerdicts`, `continuity` and `IAutoMovieCompilerFilm.attention` in `@automovie/interface`. -->

Request the compiler's motion audit on the prepared performance from a `kind: "validate"` check: `motion.audit.humanVerdicts` for the Human performers, and `motion.audit.continuity` with its ID for any other performer, which finds joint jumps and abrupt turns. Request `film.attention` with `holds` for the stationary beats the scene calls for. Look at each warning's performer and film span in a draft preview.

## Handoff

At handoff, run `pnpm run check --subject <name> --require <stage> --run`. The stage requires every listed check to pass, whatever `--only` selects. Keep a failing stage open, and rerun stale checks after a change to source, inputs or the installed SDK.

Use `kind: "delivery"` for an AutoMovie render with its published report. For an externally assembled cut, bind the check to the delivered file and measure its decoded streams against the profile.
