# Motion primitives

## No hidden calculation

Trace every parameter, target, cue, phase, attachment, choice, table, callback and fallback through the primitive's source and all private helpers to the emitted declaration.

Verify that primitives and their helpers in `src/internal/` import only `@automovie/interface` and relative declaration modules, compose only public `@automovie/interface` declarations and other public primitives without cycles, and never call any template or another builder's private implementation.

Verify pure-animator authoring: express movement through timed curves, named cues, spatial targets, relative-frame attachments and releases, authored pose data and declarative phase recipes such as `phasePose` via `AutoMovieMotionPosture.phase`. Keep explicit external `influence` declarations strictly separated from core animation primitives, and reject gravity, mass, volume, inertia, equilibrium, force-derived poses or automatic collision response inside animation declarations.

Verify that authored values, targets, timing dependencies and unresolved references pass unchanged to the compiler without local arithmetic, inverse kinematics, phase or stride derivation, target interpolation, support inference, clearance or contact checks, local random draws, tolerances, heuristics, hidden input repairs, playback readers or stores. Reject body-specific numbers, tables or action-name branches.

Verify declaration-level efficiency: preserve authored statement order, symbolic timing dependencies, target references and draw identities without redundant authoring expansion or unrequested optional statements.
