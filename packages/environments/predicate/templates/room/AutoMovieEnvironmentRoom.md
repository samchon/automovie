# src/templates/room/AutoMovieEnvironmentRoom.ts#AutoMovieEnvironmentRoom.furnishedRoom

## @evidence .agents/skills/contracts/clauses.md#api-composition

`furnishedRoom` calls `src/internal/templates/declareFurnishedRoom.ts`. The room, the free areas and thresholds in `keepClear`, the absent names and the overrides pass unchanged. Every independent piece and every row member goes through public `Fixture.piece`. A row keeps its wall, aisle, span, gap, lead, replacements and either its count or its ordered keys. The template does not expand a row, round a count or measure a replacement.

The author describes the room through relations between named things. Geometry's `environmentFurnishing.ts` finds their places and reserves the stated clear areas. A piece that leaves the room, enters a free space or lacks its depth is reported at its relation or clearance, and it is neither moved nor resized to fit.

`selectFurnishing.ts` removes the absent independent pieces and everything that stands on or beside them, directly or through others. A row member of the same name belongs to its group and stays. An absent name that is also supplied gives a `duplicate` finding, and the supplied piece is kept. `furnitureRelations.ts` reports an invalid count, a repeated key or a duplicate piece at its field and continues with the rest.

A key addresses one group. `ENVIRONMENT_KINDS.ts` chooses the own model of that key before models are resolved, so the replaced item is never requested under the old one. A missing keyed model gives a finding at that key and does not bring the common item back. Each member has its own path and pose, which keeps the other groups and their controls independent.

This verdict comes from the selection, relation and placement source.

- satisfied: true

# src/templates/room/AutoMovieEnvironmentRoom.ts#AutoMovieEnvironmentRoom.plannedRoom

## @evidence .agents/skills/contracts/clauses.md#api-composition

`plannedRoom` calls `src/internal/templates/declarePlannedRoom.ts`. Each slot's name becomes the piece's id, and public `Fixture.piece` receives its model, relation, clearances and prop. The author states the room and every relation. No slot name has a meaning here, so a slot called `bed` and one called `desk` follow the same code.

A slot is empty only when it is optional and its model is undefined. Its name then goes into `absent` and no piece is declared. Geometry's `selectFurnishing.ts` removes the pieces that depend on it, following supports, neighbors, the second neighbor of `beside.across` and every target of an outline. It does this after overrides, so a dependent that the author has given a place of its own remains. The template does not trace dependencies itself.

An unknown reference and an independent cycle are not dependents of an empty slot. They stay in the declaration, and `furnitureRelations.ts` or the layout reports them. A required slot without a model also stays, as `{ part: undefined }`, and is reported at that piece. A null model is not undefined, so an optional slot with null is reported too instead of being taken as empty.

The composition with and without optional occupants follows from the one condition and the selector above.

- satisfied: true

# src/templates/room/AutoMovieEnvironmentRoom.ts#AutoMovieEnvironmentRoom.roomSpace

## @evidence .agents/skills/contracts/clauses.md#api-composition

`roomSpace` calls `src/internal/templates/declareRoomSpace.ts`, which uses only public `Fixture.placementSet` and `Space.compose`. The pieces become placements in their stated order. The id, layout and child spaces pass to the space, and the opening installations are assigned as given. The template defaults nothing and computes nothing.

The author's frames, supports and other relations locate the pieces. Installations name their openings by path. The space gives each piece one literal name, and `resolvePartSpace.ts` in Geometry reports a repeated name or a second installation of one opening while it keeps the first.

A keyed use keeps its copies, slot and draw. `bindPartSpace.ts` in the compiler binds each copy under its key, so an edit of the list changes the requested members only. It reports a missing part at `places[i].use.part` or `openings[i].use.part`, below the child or the replaced key that declares it, and binds the siblings. An unknown reference has the same reach.

The two public calls and their readers account for all five inputs.

- satisfied: true

