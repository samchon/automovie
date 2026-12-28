# src/operations/AutoMovieFilmOperations.ts#AutoMovieFilmOperations.install

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`IBinding.Subject` (`src/internal/binding/IBinding.ts`) derives its model-source targets from `IAutoMovieCompilerModel.ISource`, and `projectStaging.ts` filters out only the six non-model structural declaration kinds (`rig`, `environment`, `staging`, `scene`, `shot`, `sequence`). Neither file names any body, action, or object family; any new drawable declaration family plays on unchanged code (asserted in `src/internal/binding/projectShot.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The camera, attention and sound constants on the `install` path state their works, origins, units, ranges and limit behavior: `QUATERNION_NLERP_DOT_THRESHOLD` (Shoemake 1985, `src/internal/camera/preparePlacement.ts`), `PERIOD` and `PERIOD_STEP_EPSILON` (`src/internal/attention/measureStagedAttention.ts`), `ANTIPODE_SINE_LIMIT` (Shoemake 1985 & Rodrigues, `src/internal/camera/blendAround.ts`), and the sound constants under `renderProductionSound` (Cooley-Tukey FFT, `SPEECH_EDGE_SECONDS`, `OPEN_UNIT_BOUND`, `RING`, `NYQUIST_SAFETY_RATIO`, `SILENCE_PEAK_FLOOR`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/operations/AutoMovieFilmOperations.test.ts` installs the film family through the public root and compiles films over two unrelated rigs and bearings (`postMotion` vertical pole and `horseMotion` quadruped), verifying resolved camera views and asserting that a shot referencing a missing staging returns `value: null` with diagnostic errors explaining why nothing exists to give.

The same suite renames the declarations and reverses their order, then compares the resulting projection, camera and exposure. It verifies all three registered service identities. Fixed, keyed and single placements carry each original error or warning once. Both rigs require one pose per side for three continuity checks at one cut, independent of order. The two-layer clock plan and the complete views agree on the shown entry, time, weights and findings while only the complete views read full poses.

- satisfied: true

# src/operations/AutoMovieFilmOperations.ts#AutoMovieFilmOperations.transport

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`clock`, `playback` and `audioStarts` read only rational frame rates, transport intervals, rates, cues and asset durations; no action, body, rig or object kind enters any path.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Exact BigInt rational frame arithmetic (`src/internal/production-clock/`) and linear transport/cue scheduling (`src/internal/transport/playback.ts`, `src/internal/transport/audioStarts.ts`) with no chosen constants beyond standard binary64 overflow checks; invalid intervals, rates and assets return refusal findings with `value: null`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/operations/AutoMovieFilmOperations.test.ts` calls `AutoMovieFilmOperations.transport()` through the public root across unrelated frame rates (`30000/1001` and `24`), advances a playback transport, plans an audio cue start and asserts refusal on an inverted interval (`[4, 2]`).

- satisfied: true
