# src/services/AutoMovieCompilerStagingCompilation.ts#AutoMovieCompilerStagingCompilation.install

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`install` delegates to `registerStaging` in `src/internal/staging-compilation/`. Its compiler reads the staging, its rigs, the continuation and the requested outputs through `compileStagingMotion`. The registered inspection callback supplies any owner findings. The compiler treats them as findings on the declaration. `tellWorn.test.ts` checks that boundary.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The meeting-contact round limit (`AutoMovieKinematicsTouchFinding.ROUNDS_OF_BODY * bodies.length` rounds per staged body) and its exhausted-round outcome (best available motion with `report.rounds` and `undecided` findings) are documented on `install` (`src/services/AutoMovieCompilerStagingCompilation.ts`). Opaque `played` and `loadReader` answers are charged their real reachable byte sizes (`src/internal/records/acceptAnswer.ts`, `inspectOpaque` plus `LOAD_SOURCE` owner sharing) so session capacity bounds them honestly. Stripping the report from the motion key and building the report lazily are kept.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

Exhausted rounds emit `undecided` findings (`src/internal/staging-compilation/tellMissed.ts`). `tellMissed.test.ts` proves it with "rounds that stopped before a meeting settled are told as undecided at its first body". `src/AutoMovieCompilerFacade.test.ts` compares an edited jointed rig with a fresh one in "jointed staging edit-versus-fresh parity and barrier staging sanity". The suites of whole people, horses and machines are abolished, and the walks, the strikes, the glass, the excavator with a pipe and the handshake that failed in them stay open defects. Repair: find the cause of each in a small case of its owner.

- satisfied: false

# src/services/AutoMovieCompilerStagingCompilation.ts#AutoMovieCompilerStagingCompilation.open

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`open` uses the same passes as `install` through `registerStaging`. It identifies a staging by its declared id. The compilation record compares the complete input and tracks reads of other declarations. `recordStagingReport` selects the report without consulting any rig or body names.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

One `played` record serves `compile`, `motion`, `report`, `loads` and `prepareLoads`. The compiler keeps the authored report selection in the compilation input and removes it from the playback input. `recordStagingReport` projects the report from that compilation within the session. A motion-only request skips reporting. The meeting-contact round limit and its exhausted-round result are stated on `open`. `acceptAnswer.ts` and `inspectOpaque.ts` charge retained playback and reader buffers through `LOAD_SOURCE` in `registerStaging.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`loadReader`, `prepareLoads` and `loads` (`src/services/AutoMovieCompilerStagingCompilation.ts`, `src/internal/staging/installStaging.ts`) propagate the played motion's errors and warnings beside the fallback reader and load values. `src/internal/staging-compilation/registerStaging.test.ts` proves it for errors with "the loads of a staging whose body has no rig come with that fault"; no case proves it for warnings. `tellMissed.ts` emits `undecided` findings for exhausted rounds, which `tellMissed.test.ts` proves. The motions that failed in the abolished suites of whole people, horses and machines stay open defects. Repair: find the cause of each in a small case of its owner.

- satisfied: false
