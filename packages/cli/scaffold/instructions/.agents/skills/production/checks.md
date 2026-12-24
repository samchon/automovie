# Production checks

Define acceptance criteria for the commissioned outputs. Required stages encode only the commission's acceptance criteria. For executable checks, create `src/executable/check.ts` with a default export of typed `IAutoMovieProductionCheck` targets from `@automovie/interface`. State each check's expectation, scope and measured result. List required IDs under `required[stage]`.

Import the measuring code statically from the check module and name that module as the check's `source`. The CLI binds the loaded source graph before the callback runs, so it refuses a `source` that the check module did not load. List every file the result depends on in `inputs`, including data outside the loaded graph. A directory input is refused.

Name the participant, effector, prop and interval in the check's `scope`.

### Kinds of its own

<!-- @reference `AutoMovieHostProduction.ICheckKind` in `@automovie/host`. -->

When no installed kind can judge a result, such as a printed schedule, export `kinds` from the check module with a list of `AutoMovieHostProduction.ICheckKind` from `@automovie/host`. Give each a name no installed kind has. Type its targets as `IAutoMovieProductionCheck<Check>` with the kind's own check type.

## First witness

As soon as the first staged passage provides a check's witness, run that check with `pnpm run check --subject <name> --only <check> --run`.

When the witness is missing, throw an error that names it instead of returning a number. Keep that criterion pending until the witness exists. When several conditions form one criterion, require them on the same effector at the same played occurrence. Locate an interrupted action from what played, not from its planned time. Use a [bounded capture](../visual-debugging/capture.md#times) for a picture question.

## Headless camera checks

<!-- @reference `IAutoMovieProductionCheckValidation` and `IAutoMovieResult` in `@automovie/interface`; `AutoMovieRenderInspectionCamera.precheckFilm` and `IAutoMovieRenderFilmProduction.inspectionCamera` in `@automovie/render`. -->

Use a `kind: "validate"` check to sample the delivery camera before opening the renderer. In the check module, import the film from `src/composition/films`, choose a named subject and call `AutoMovieRenderInspectionCamera.precheckFilm(name, film)` from `validate`. Declare the inputs outside the loaded source graph as for a measurement.

Declare the subjects the delivery camera must show in the film's `inspectionCamera` reader. If the film and renderer load separate copies of Three.js, pass the film's namespace as `{ three: THREE }` to `precheckFilm` and include the lockfile that resolves it in the check's `inputs`. Inspect unmeasured subjects and confirm their visibility in the rendered view before accepting that criterion.

Give the check an ID such as `camera` and run `pnpm run check --subject <name> --only camera --run`. Add `--json` to inspect the whole report, including warnings and each sampled finding. Add the ID to a required stage only when that stage requires the sampled criterion to pass. Inspect the named problem interval in a draft preview, then verify the final view on the delivery pixels.

## Acting rhythm checks

<!-- @reference `IAutoMovieCompilerMotionAudit.humanVerdicts`, `continuity` and `IAutoMovieCompilerFilm.attention` in `@automovie/interface`. -->

Use a `kind: "validate"` check to request the compiler's motion audit on the prepared performance. `motion.audit.humanVerdicts` judges the Human performers and refuses a performance without one. For any other performer, request `motion.audit.continuity` with its ID, which finds joint jumps and abrupt turns. Request `film.attention` with `holds` for the stationary beats the scene calls for. Inspect each warning's performer and film span in a draft preview.

## Handoff

At handoff, run `pnpm run check --subject <name> --require <stage>`. Add `--run` to execute measurements or validations and refresh configured captures. `--only` limits execution. The stage still requires every listed check to pass. Record the result and keep a failing stage open.

Rerun stale checks after changes to loaded source or inputs, and after an update of AutoMovie that changes the form of its receipts. Rerun headless validations after changes to the resolved AutoMovie SDK.

Use `kind: "delivery"` for an AutoMovie render with its published report. For an externally assembled cut, bind the executable check to the delivered file and measure its decoded streams against the profile. Record observed cue times in the film's acceptance record.
