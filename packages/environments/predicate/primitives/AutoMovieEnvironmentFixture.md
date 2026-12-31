# src/primitives/AutoMovieEnvironmentFixture.ts#AutoMovieEnvironmentFixture.placementSet

## @evidence .agents/skills/contracts/clauses.md#api-composition

`placementSet` calls only `src/internal/primitives/declarePlacementSet.ts`. It renames `part` to `use` and wraps a raw part or reference through `asPartUse.ts`. An existing use keeps its slot, copies, draw and bindings. Every other field passes unchanged, including the frame, support, way or stop relation and the location.

The list keeps the caller's order and names. Expansion of copies is left to the compiler. `bindPartSpace.ts` in `packages/compiler/src/internal/session/part-model` binds each copy under its placement name and key, so inserting, removing or reordering a sibling does not change the path that a retained copy draws from.

A missing or null part stays under `use.part` on its own placement. `bindPartTree.ts` reports `The part use has no source.` once, before any copy is entered, and `bindPartSpace.ts` places the finding at `places[i].use.part`. That use publishes no binding, and the remaining placements bind normally. An unknown reference follows the same route with its own finding.

`Fixture.placementSet and Room.roomSpace keep slots, copies and the requested membership` in `src/internal/test/editedSpaces.test.ts` adds, removes and reorders keys, compares a fresh compiler and reads an unknown reference beside a sound piece.

`Fixture.placementSet reports a missing part and keeps its siblings`, the same case `in a nested room` and `Fixture.placementSet reports one missing part once for all of its copies` in `src/internal/test/missingSources.test.ts` remove and restore the source.

Running these cases, independent review and CI are obligations beyond this reading of the source.

- satisfied: true

# src/primitives/AutoMovieEnvironmentFixture.ts#AutoMovieEnvironmentFixture.piece

## @evidence .agents/skills/contracts/clauses.md#api-composition

`piece` calls only `src/internal/primitives/declareFixture.ts`. The id, relation and clearances pass unchanged. The model becomes a use through the same `asPartUse.ts` as a placement, and an omitted `prop` becomes an empty record that makes no claim.

The author states the relation by which the piece stands, such as a wall, a support or a neighbor, and the floor that it keeps clear. The primitive measures neither the piece nor the room. Geometry's `environmentFurnishing.ts` and `furnitureRelations.ts` place it and report a repeated piece or clearance name.

A supplied use keeps its names, draw, scale and choices, so the caller's object is neither replaced nor given an assumed size. A missing model stays as `{ part: undefined }`, and the finding falls on that piece while independent pieces are placed.

`Room.furnishedRoom`, `Room.plannedRoom` and through them `Focus.compose` make every piece and row member with this one function.

`src/templates/room/replacements.test.ts`, the clearance case in `src/executable/cases/layoutRelations.test.ts` and `plannedRoom preserves a required slot with missing model` in `src/internal/test/declarationFaults.test.ts` exercise replacement, clearance and the missing source.

The four mapped fields and their readers settle this clause from source. No run of those cases, independent review or CI result exists for this revision.

- satisfied: true
