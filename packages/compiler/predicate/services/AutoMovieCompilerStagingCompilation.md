# src/services/AutoMovieCompilerStagingCompilation.ts#AutoMovieCompilerStagingCompilation.install

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`install` is `open(props).compile`, so it has the same call path. That path names dressing on a body: the `isWornBy` input and `IIsWornBy` type (`src/services/AutoMovieCompilerStagingCompilation.ts:48-56`), the pass `src/internal/staging-compilation/tellWorn.ts` with its dressings, wearer and cloth, and `src/internal/rig-reading/isWornBy.ts`. Repair: delete these and let the owner of worn things register what it has to tell.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The round limit has no stated origin, unit or result in the compiler. The JSDoc says only "a fixed number of rounds" (`:152`), while the code stops at `ROUNDS_OF_BODY` times the number of bodies (`src/internal/staging-compilation/playLeg.ts:189-191`) and returns success with the open meetings only in `report.rounds` (`:202-221`). The opaque `played` and `loadReader` answers (`:227-252`) are charged 8 bytes each (`src/internal/records/acceptAnswer.ts:52`), so the session capacity does not bound them. Stripping the report from the motion key and building the report lazily are kept. Repair: state the limit and charge the opaque answers by size.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

Not verified. On CI at `d7d2963f66`, `AutoMovieCompilerStagingTrial.test.ts` passed 5 of 25, and `AutoMovieCompilerStagingPartners.test.ts` passed 1 of 16 before its time limit; later kinematics and physics commits have no CI run. Rounds that did not settle give no finding. Edit-versus-fresh parity and an unrelated staging are covered for still bodies only (`src/AutoMovieCompiler.test.ts:578`), not for unrelated jointed rigs. Repair: make those suites pass on CI, tell exhausted rounds as findings and add the jointed comparison.

- satisfied: false

# src/services/AutoMovieCompilerStagingCompilation.ts#AutoMovieCompilerStagingCompilation.open

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The records that `open` registers pass `isWornBy` to the compilation (`src/services/AutoMovieCompilerStagingCompilation.ts:239-240`), and `src/internal/staging-compilation/tellWorn.ts` decides findings from whether a dressing is worn by a body. Both are knowledge of a kind of object. Repair as for `install`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

One `played` record serves compile, motion, report and loads, the report is built on demand and report-only edits do not solve again. The same two breaks as in `install` remain: the meeting round limit is stated nowhere with its origin and result (`src/internal/staging-compilation/playLeg.ts:189-221`), and the opaque `played` and `loadReader` answers are charged 8 bytes each (`src/internal/records/acceptAnswer.ts:52`). Repair as for `install`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

The same CI failures apply (`StagingTrial` 20 of 25 failed and `StagingPartners` not finished at `d7d2963f66`). `loadReader` also drops the errors and warnings of the played motion (`src/services/AutoMovieCompilerStagingCompilation.ts:253-276`), so `loads` and `prepareLoads` answer success and tell none of them. The JSDoc says only that loads fail when there is no motion (`:113-115`). This was found by reading, not run. Repair: make the suites pass, and hand the findings of the motion on beside the loads.

- satisfied: false
