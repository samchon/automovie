# src/services/AutoMovieCompilerStagingCompilation.ts#AutoMovieCompilerStagingCompilation.install

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`install` is `open(props).compile`, so it shares the same subject-free call path (`src/services/AutoMovieCompilerStagingCompilation.ts`, `compileStaging.ts`, `compileStagingMotion.ts`, `playStagingMotion.ts`, `reportPlayed.ts`, `registerPasses.ts`). `isWornBy` and `IIsWornBy` were deleted from `AutoMovieCompilerStagingCompilation` and replaced by a generic, owner-registered post-play inspection hook `inspect?: IInspectPlayed`; no dressing, wearer, cloth, or skin knowledge exists on the service call path (verified in `src/internal/staging-compilation/tellWorn.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The meeting-contact round limit (`AutoMovieKinematicsTouchFinding.ROUNDS_OF_BODY * bodies.length` rounds per staged body) and its exhausted-round outcome (best available motion with `report.rounds` and `undecided` findings) are documented on `install` (`src/services/AutoMovieCompilerStagingCompilation.ts`). Opaque `played` and `loadReader` answers are charged their real reachable byte sizes (`src/internal/records/acceptAnswer.ts`, `inspectOpaque` plus `LOAD_SOURCE` owner sharing) so session capacity bounds them honestly. Stripping the report from the motion key and building the report lazily are kept.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

Exhausted rounds now emit `undecided` findings (`src/internal/staging-compilation/tellMissed.ts`, verified in `demandAndLazy.test.ts`, 9/9 PASS locally), and jointed-rig edit-versus-fresh parity is verified in `src/AutoMovieCompilerFacade.test.ts` (10/10 PASS locally). Still awaits CI confirmation: on CI at `d7d2963f66`, `AutoMovieCompilerStagingTrial.test.ts` passed 5 of 25 and `AutoMovieCompilerStagingPartners.test.ts` passed 1 of 16 before its time limit, and later kinematics/physics fixes have not yet completed a CI run. Repair: confirm those suites pass on CI.

- satisfied: false

# src/services/AutoMovieCompilerStagingCompilation.ts#AutoMovieCompilerStagingCompilation.open

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The records that `open` registers pass only the generic, owner-registered `inspect` callback (`src/services/AutoMovieCompilerStagingCompilation.ts`, `compileStagingMotion.ts`). No dressing, wearer, cloth, or skin knowledge exists in `open` or its call path (verified in `src/internal/staging-compilation/tellWorn.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

One `played` record serves `compile`, `motion`, `report`, `loads` and `prepareLoads`, the report is built lazily on demand, and report-only edits do not solve again. The meeting-contact round limit (`AutoMovieKinematicsTouchFinding.ROUNDS_OF_BODY * bodies.length` rounds) and its exhausted-round result are stated on `open`, and opaque `played` and `loadReader` answers are charged their real reachable byte sizes (`src/internal/records/acceptAnswer.ts` + `LOAD_SOURCE`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`loadReader`, `prepareLoads` and `loads` (`src/services/AutoMovieCompilerStagingCompilation.ts`, `src/internal/staging/installStaging.ts`) now propagate the played motion's errors and warnings beside the fallback reader and load values (verified in `src/internal/staging-compilation/demandAndLazy.test.ts`, 9/9 PASS locally), and `tellMissed.ts` emits `undecided` findings for exhausted rounds. Still awaits CI confirmation on `AutoMovieCompilerStagingTrial.test.ts` and `AutoMovieCompilerStagingPartners.test.ts`. Repair: confirm those suites pass on CI.

- satisfied: false
