# Production checks

<!-- @reference `IAutoMovieProductionCheck` in `@automovie/interface`; `AutoMovieHostProduction.ICheckKind` in `@automovie/host`. -->

Encode only the commission's acceptance criteria as required checks. In `src/executable/check.ts`, default-export typed `IAutoMovieProductionCheck` targets from `@automovie/interface`. Give each an expectation, scope (participant, effector, prop, interval) and measured result. List required IDs under `required[stage]`.

Import measuring code statically from the check module, name that module as `source` and list every other file dependency in `inputs`. When no built-in kind fits (such as a printed schedule), export `kinds` with `AutoMovieHostProduction.ICheckKind` entries.

## First witness

Run `pnpm run check --subject <name> --only <check> --run` as soon as the first staged passage supplies a witness.

If a witness is missing, throw an error naming it. Return no number and keep the criterion pending. Require compound conditions on the same effector at the same played occurrence. Locate interrupted actions from playback. Use [bounded capture](../visual-debugging/capture.md#times) for picture questions.

## Headless camera checks

<!-- @reference `IAutoMovieProductionCheckValidation` and `IAutoMovieResult` in `@automovie/interface`; `AutoMovieRenderInspectionCamera.precheckFilm` and `IAutoMovieRenderFilmProduction.inspectionCamera` in `@automovie/render`. -->

Before rendering, declare required subjects in the film's `inspectionCamera` reader. Sample the delivery camera by calling `AutoMovieRenderInspectionCamera.precheckFilm(name, film)` from a `kind: "validate"` check. If film and renderer load separate Three.js instances, pass `{ three: THREE }` and add the lockfile to `inputs`.

Verify unmeasured subjects in the rendered view, inspect flagged intervals in a draft preview and confirm on delivery pixels.

## Motion audit

<!-- @reference `AutoMovieCompiler.audit` in `@automovie/compiler`; `IAutoMovieStagingAudit` and `IAutoMovieCompilerFilm.attention` in `@automovie/interface`. -->

Audit the whole film with one `AutoMovieCompiler.audit(results)` call over `compiler.staging.compile` outputs in a `kind: "validate"` check. Require `passed` and inspect every failed or unverified entry of `items`. Request `film.attention` with `holds` for intentional stationary beats, and inspect each finding in a draft preview.

## Handoff

At handoff, run `pnpm run check --subject <name> --require <stage> --run`. The stage requires every listed check regardless of `--only`. Record results, keep failing stages open and rerun stale checks after source, input or SDK changes.

Use `kind: "delivery"` for AutoMovie renders with published reports. For external assembly, bind the check to the delivered file and measure decoded streams against the profile.
