# src/primitives/AutoMovieEnvironmentFixture.ts#AutoMovieEnvironmentFixture.placementSet

## @evidence .agents/skills/contracts/clauses.md#api-composition

`placementSet` calls only `src/internal/primitives/declarePlacementSet.ts`, which renames `part` to `use`, wraps a source that is not already a use and keeps every other field, so `copies` and `slot` stay on the use. `Fixture.placementSet and Room.roomSpace keep slots, copies and the requested membership` in `src/internal/test/editedSpaces.test.ts` adds, removes and reorders keys, asserts the preserved `slot` and `copies`, compares each edit with a fresh compiler and reads an unknown reference reported beside the good piece.

In earlier checks the compiler kept the requested keys, slots and copy counts after insertion, deletion and reordering.

`declarePlacementSet.ts` used to check for `part` on a missing source and could throw before the next placement. It now shares `src/internal/primitives/asPartUse.ts` with `Site.placement`. Each frame, support, way or stop relation, literal key and location stays on its placement. For a missing part, `packages/compiler/src/internal/session/part-model/bindPartSpace.ts` binds the faulty use once before entering any copies. `bindPartTree.ts` supplies one `partModel.bind` finding of kind `missing` at `root.part`. The space binder reports it at `places[i].use.part` without publishing a copy or a model binding. `registerPartModelQueries.ts` skips assembly for this use. The unknown-reference case supplies an actual reference. An omitted or null part and retention of the sibling remain unverified.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFixture.ts#AutoMovieEnvironmentFixture.piece

## @evidence .agents/skills/contracts/clauses.md#api-composition

`piece` calls only `src/internal/primitives/declareFixture.ts`. It wraps a source that is not already a use, keeps a use, defaults `prop` to an empty record and passes `relation`, `clear` and the identifier through. It now also passes a missing model on as `{ part: undefined }` for the compiler to report. Its effect is checked by `src/templates/room/replacements.test.ts`, by the clearance case in `src/executable/cases/layoutRelations.test.ts`, by `src/internal/test/relations.test.ts` and by the missing-model case in `src/internal/test/declarationFaults.test.ts`.

Earlier row edits kept the neighboring pieces. The missing model and clearance faults reached their owning declarations.

The old furnishing and placement paths wrapped sources separately and differed on an omitted required model. `declareFixture.ts` now uses `asPartUse.ts` for both the direct room piece and the repeated row member. A missing part stays on the use. A supplied use retains its names, draw, scale, bindings, choices and seed. `plannedRoom preserves a required slot with missing model` in `src/internal/test/declarationFaults.test.ts` expects the exact finding and an independent fixture. There is no run of the revised binding with a missing or null source.

- satisfied: false
