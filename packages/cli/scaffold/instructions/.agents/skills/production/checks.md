# Production checks

Encode the commission's acceptance criteria, and nothing else, as required checks. In `src/executable/check.ts`, export typed `IAutoMovieProductionCheck` targets from `@automovie/interface` as the default, each with its expectation, its scope of participant, effector, prop and interval, and its measured result. List the required IDs under `required[stage]`.

Import the measuring code statically from the check module and name that module as the check's `source`. List every other file the result depends on in `inputs`, one by one.

<!-- @reference `AutoMovieHostProduction.ICheckKind` in `@automovie/host`. -->

When no installed kind can judge a result, such as a printed schedule, export `kinds` from the check module with a list of `AutoMovieHostProduction.ICheckKind`.

## First witness

As soon as the first staged passage provides a check's witness, run that check with `pnpm run check --subject <name> --only <check> --run`.

When the witness is missing, throw an error that names it instead of returning a number, and keep the criterion pending. When several conditions form one criterion, require them on the same effector at the same played occurrence. Locate an interrupted action from what played, not from its planned time. Use a [bounded capture](../visual-debugging/capture.md#times) for a picture question.

## Headless camera checks

<!-- @reference `IAutoMovieProductionCheckValidation` and `IAutoMovieResult` in `@automovie/interface`; `AutoMovieRenderInspectionCamera.precheckFilm` and `IAutoMovieRenderFilmProduction.inspectionCamera` in `@automovie/render`. -->

Sample the delivery camera before opening the renderer: declare the subjects it must show in the film's `inspectionCamera` reader, and call `AutoMovieRenderInspectionCamera.precheckFilm(name, film)` from a `kind: "validate"` check. If the film and renderer load separate copies of Three.js, pass the film's namespace as `{ three: THREE }` and include the lockfile in the check's `inputs`.

Confirm unmeasured subjects in the rendered view. Inspect the named problem interval in a draft preview, then verify the final view on the delivery pixels.

## Acting rhythm checks

<!-- @reference `AutoMovieCompiler.audit` in `@automovie/compiler`; `IAutoMovieStagingAudit` and `IAutoMovieCompilerFilm.attention` in `@automovie/interface`. -->

Judge the whole film with one call of `AutoMovieCompiler.audit(results)` over the results of `compiler.staging.compile` from a `kind: "validate"` check. Require the state `passed`, and read every failed or unverified entry of `items`. Request `film.attention` with `holds` for the stationary beats the scene calls for. Inspect each finding's performer and film span in a draft preview, and look there for joint jumps and abrupt turns.

## Handoff

At handoff, run `pnpm run check --subject <name> --require <stage> --run`. The stage requires every listed check to pass, whatever `--only` selects. Record the result and keep a failing stage open. Rerun stale checks after a change to loaded source, inputs or the installed SDK.

Use `kind: "delivery"` for an AutoMovie render with its published report. For an externally assembled cut, bind the check to the delivered file and measure its decoded streams against the profile.
