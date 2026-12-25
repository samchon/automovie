# src/services/AutoMovieCompilerRigReading.ts#AutoMovieCompilerRigReading.install

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call path is keyed by kind of object. `RIG_READERS` is a hand-written table from declaration type to reader (`src/internal/rig-reading/RIG_READERS.ts:15-25`: model, supplied model, human, skin, dressing, garment, environment), and its comment says a new type is a row there. The path behind it has separate figure, dressing and garment readers, names wheels and their tread (`src/internal/rig-reading/modelWheels.ts:36`), and the production services list the human generator with the garment solver (`src/internal/session/productionServices.ts:19`). The clause requires deletion and rewrite. Repair: let each declaration owner register its rig reader and generators, and delete the table and the subject-named readers from the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

Caching and demand are kept: one record per target, id and scope, the location left out of the key, and drawn offsets in their own lazy record (`src/services/AutoMovieCompilerRigReading.ts:68-121`). Domain calculation is not delegated: the compiler lays out cord rest shapes and pieces (`src/internal/rig-reading/modelCords.ts`), sheets (`modelSheets.ts`) and sewn garments (`garmentRig.ts`). `ROUNDING = 1e-9` states no origin or unit (`modelCords.ts:32`, `partCords.ts:292`), and the minimum of two pieces of a free cord is unexplained (`modelCords.ts:158`). Repair: move these calculations to geometry and physics and cite their contracts.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

The 18 tests of `src/services/AutoMovieCompilerRigReading.test.ts` passed on CI at `d7d2963f66`; they cover findings, reuse (`:355`) and lazy drawing through the public session (`:384`). Edit-versus-fresh equivalence is shown only indirectly, for one environment over a box model (`src/AutoMovieCompiler.test.ts:578`); no test compares a model, figure, garment or dressing rig with a fresh session, and `:355` compares only with the earlier answer. A missing joint product gives an empty success without saying why (`src/internal/rig-reading/readDrawn.ts`, `joints === null`); the rig read is expected to tell it, which no test asserts for the drawn record. Repair: add fresh-session comparisons for each reader and state the reason of an empty drawing.

- satisfied: false
