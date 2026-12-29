# src/templates/room/AutoMovieEnvironmentRoom.ts#AutoMovieEnvironmentRoom.furnishedRoom

## @evidence .agents/skills/contracts/clauses.md#api-composition

`furnishedRoom` calls `src/internal/templates/declareFurnishedRoom.ts`, which keeps the room, clearances and overrides, sets `type: "furnishing"`, and maps every independent and row piece through the public `AutoMovieEnvironmentFixture.piece`. Rows are not expanded and no layout is solved here. The catalog case varies `keepClear`, `pieces`, `rows` and `overrides`. `src/internal/test/relations.test.ts#replaces one supplied item inside a keyed relation` adds, removes, reorders and replaces keys in a row and passes a too narrow room through, and `src/internal/test/relations.test.ts#attributes a missing keyed model to its literal selection and retains the other cabinets` locates a missing keyed model. `src/executable/cases/layoutRelations.test.ts#a furnished room hangs a wall piece at its stated elevation and reports repeated or empty clearances by name` checks a stated elevation and reports faulty clearances by path.

These keyed and clearance cases passed in the full Environments suite at commit 720fe02abb2: CI run 52530462064, job 162522273720, 340 of 340 tests. Edits still uncommitted in the checkout are not covered.

- satisfied: true

# src/templates/room/AutoMovieEnvironmentRoom.ts#AutoMovieEnvironmentRoom.plannedRoom

## @evidence .agents/skills/contracts/clauses.md#api-composition

`plannedRoom` calls `src/internal/templates/declarePlannedRoom.ts`, which omits slots without a model and then their dependents by walking the relations' named references, and maps the rest through the public `Fixture.piece`. `src/templates/room/AutoMovieEnvironmentRoom.test.ts#keeps supplied parts and omits only dependents of empty slots` checks a filled and an empty optional slot and keeps an unknown host for diagnosis.

Defect 1: `references` switches over `relation.type` with no default. A relation whose runtime type is none of the known ones returns `undefined`, and the `for` loop throws a `TypeError` in place of a compiler finding. Owner: Environments. Repair: return no references for an unknown type so the piece reaches the compiler.

Defect 2: a slot without `optional: true` whose `model` is `undefined` is omitted like an optional one, so a missing required occupant disappears with no finding. Owner: Environments. Repair: omit only optional slots and pass the required one to the compiler.

- satisfied: false

# src/templates/room/AutoMovieEnvironmentRoom.ts#AutoMovieEnvironmentRoom.roomSpace

## @evidence .agents/skills/contracts/clauses.md#api-composition

`roomSpace` calls `src/internal/templates/declareRoomSpace.ts`, which uses only the public `Fixture.placementSet` and `Space.compose` and assigns `openings` as given. It fills no opening and solves no placement. The catalog case varies `layout`, `openings` and `children`, and `src/templates/room/replacements.test.ts` composes keyed cells from it.

Missing proof: the required `id` and `pieces` have no controlled pair here: no case adds, removes or reorders pieces through this function, and no faulty piece reference or opening is passed through it to read the finding. Owner: Environments tests. Repair: edit the piece list of one room space and add one missing reference beside a sound piece.

- satisfied: false
