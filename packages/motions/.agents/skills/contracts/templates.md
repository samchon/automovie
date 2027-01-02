# Motion templates

## No hidden calculation

Trace every parameter, body role, target, cue, phase, attachment, handover, manner, choice, table, callback and fallback through the template's source and all private helpers to the emitted declaration.

Verify that templates and their helpers in `src/internal/` import only `@automovie/interface` and relative declaration modules, compose only public primitives and other public templates on one clock without cycles, and never call another builder's private implementation.

Verify pure-animator choreography: express multi-phase actions through timed curves, named cues, spatial targets, relative-frame attachments and releases, handovers and declarative phase recipes such as `AutoMovieMotionPosture.phase`. Leave unconstrained axes open or at incoming values, preserve intended misses as valid outcomes, and reject gravity, mass, volume, inertia, equilibrium, balance simulation or automatic collision response.

Verify that authored inputs, target references and timing dependencies pass unchanged so retiming propagates automatically, without local arithmetic, stride or delay solving, inverse kinematics, target interpolation, clearance or contact checks, local random draws, fallback heuristics, hidden repairs, playback readers or stores. Reject body-specific tables or action-name hardcoding.

Verify declaration-level efficiency: expose moments by path, state repeated cycles and shared approaches once, and omit inactive choices or unrequested optional movements without redundant authoring work.
