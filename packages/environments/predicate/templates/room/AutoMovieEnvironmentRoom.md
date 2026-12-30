# src/templates/room/AutoMovieEnvironmentRoom.ts#AutoMovieEnvironmentRoom.furnishedRoom

## @evidence .agents/skills/contracts/clauses.md#api-composition

`src/internal/templates/declareFurnishedRoom.ts` retains the room, free areas or named thresholds in `keepClear`, absent names and placement overrides. Its two mapping callbacks send independent pieces and row members through public `Fixture.piece`. In `src/internal/primitives/declareFixture.ts` an existing use keeps its slot, bindings and copies. A part or reference becomes the source of a use. Each piece keeps its id, relation, clearances and prop settings, with an empty prop record when omitted.

Each row retains its id, starting wall, aisle, wall reference, span, gap and lead. The compiler receives the original count or ordered keys, including an empty key list. The `byKey` table addresses a replacement by key and piece id. The lead uses the group path and the other members append their own ids. A row member and an independent fixture may therefore share a name. The builder never expands the row, rounds a count, measures a replacement or reserves floor space locally.

`src/internal/templates/declareFocus.ts` uses public `Room.furnishedRoom` with the supplied focus and the stations facing it through an `outline` relation. The catalog case varies `keepClear`, `pieces`, `rows` and `overrides`. `src/internal/test/relations.test.ts` edits and faults keyed rows. `src/executable/cases/layoutRelations.test.ts` checks an elevation and faulty clearances.

In earlier checks keyed row edits retained the independent room pieces. The compiler reported invalid clearances against the relevant relation.

`src/internal/templates/declareFurnishedRoom.ts` forwards `absent` with the room and overrides. Each piece still goes through `Fixture.piece`, including each row member. The `furnishedRoom.absent` catalog case lists the independent `stand` as absent while supplying it. It requires one `duplicate` at `entries[0].content.absent[0]`, retention of `unit/stand` and no change to `unit/row-1/stand`. The first expectation failed because it stopped at the row name. `IAutoMovieEnvironmentPieceRow` specifies the member segment and the compiler returned it. The corrected path and conflict assertions passed in earlier checks.

The conflict case alone cannot show that a valid absence affects only the independent piece. The Environments case `furnishedRoom keeps a row member named like an absent support` in `src/internal/test/catalogCoverage.test.ts` requires the row's stand to keep its path, frame and bounds when the independent stand and its lamp disappear. Restoration must reproduce all three placements. A count of 0 or 1.5 must produce one placement finding at the row's `count` with the authored value, no row members and both independent pieces still present. Earlier checks passed in both fresh and reused sessions.

`AutoMovieCompiler.environment.compile` reads keyed models through Geometry's `src/internal/environment-runtime/ENVIRONMENT_KINDS.ts` and `environmentInput.ts`. `environmentLayout.ts` resolves the room tuple and `environmentFurnishing.ts` places the selected pieces. An earlier check passed but could miss a stale left desk, an unrelated finding or unchanged bounds under a half turn. The revised `relations.test.ts` checks the exact room and keyed model findings, the remaining desk through `environment.display` and `environment.collisionWorld`, and the swapped extents under a quarter turn. `layoutRelations.test.ts` now changes key order and rotation separately for lead and non-lead pieces.

Earlier checks passed for literal paths, desk bounds, missing keyed model, restoration and both override positions. The selected lead and non-lead followed their own key after reordering. Independent review and checks of the consuming focus, staged places and scaffold tea room on the same revision remain open.

The recorded position checks alone do not establish that a keyed replacement removes every old occurrence. Environments still needs the compiled membership, retained draws and sibling control states for the same edit.

The exact membership check is in `replaces one supplied item inside a keyed relation` in `src/internal/test/relations.test.ts`. It requires the complete ordered path list and a width of 0.8 m only at B after replacement, including after moving B to the front. `attributes a missing keyed model to its literal selection and retains the other cabinets` uses the single key `B/C` between `__proto__` and `constructor`. Geometry's `ENVIRONMENT_KINDS.ts` selects the own entry for that key and piece before model resolution. A missing selection must yield a reference finding without reinstating the common cabinet. These checks concern placement membership. They leave the rendered and collision membership of the replacement, its draw and the independently operated controls unverified.

- satisfied: false

# src/templates/room/AutoMovieEnvironmentRoom.ts#AutoMovieEnvironmentRoom.plannedRoom

## @evidence .agents/skills/contracts/clauses.md#api-composition

`src/internal/templates/declarePlannedRoom.ts` retains the room and uses each slot key as the piece id. Only `optional: true` with an undefined model adds that key to `absent` and omits the fixture. If every slot is occupied the declaration omits the list. For each remaining slot, public `Fixture.piece` keeps a use or wraps a part or reference, copies `relation` and `clear` and defaults an omitted `prop` to an empty declaration. A missing required source reaches the compiler as `{ part: undefined }`. An unknown reference stays present even in an optional slot.

The template forwards the keyed `overrides` without resolving dependencies. Geometry's `selectFurnishing.ts` skips incoming dependencies of an overridden piece, follows `piece`, `beside.across` and each `outline.of` target, and omits direct and transitive dependents of the absent names. Unrelated cycles and unknown references stay available for diagnosis. A relation with an unknown kind also reaches the compiler unchanged.

`plannedRoom removes dependent groups without hiding an independent cycle` in `src/internal/test/declarationFaults.test.ts` passes a forward `beside.across` dependency and an `outline.of` list through the planned room. The empty optional slot removes both dependents. The independent cycle still produces a finding beside the stable anchor. The earlier builder followed these dependencies locally in `references`. In earlier checks the fresh and restored sessions agreed.

In those checks an empty optional slot removed both dependent groups. The independent cycle remained visible to the compiler.

`src/internal/templates/declarePlannedRoom.ts` declares unfilled optional names in `absent` and passes each supplied fixture through `Fixture.piece`. The old traversal removed a shelf and lamp before a caller could override the shelf. Geometry now selects dependencies after overrides in `packages/geometry/src/internal/environment-runtime/selectFurnishing.ts`, before `readEnvironmentSource.ts` discovers model uses. The public case `a shelf override restores its load without filling the empty desk slot` in `src/templates/room/AutoMovieEnvironmentRoom.test.ts` checks the shelf at (2, 0.25, 1) m, the lamp at (2, 0.625, 1) m and contact at their shared face. Removing the override restores just the spare. The cycle and unknown-reference cases in `src/internal/test/declarationFaults.test.ts` and `src/templates/room/AutoMovieEnvironmentRoom.test.ts` still detect their independent faults.

The original planned-room cases passed when the test added the override to the returned declaration. The public plan itself had no field to request the same placement. `IPlan.overrides` now accepts the furnishing's placement overrides and `declarePlannedRoom` forwards them unchanged. Earlier checks of the shelf then passed with both the public input and the later edit. An authored elevation of −1 m remained on the declaration and produced one finding at `overrides.shelf.elevation`. `AutoMovieCompiler.environment.compile` and `environment.display` retained the drawable shelf and lamp. The catalog variation of the supplied stand, both faulty slots and the independent cycle also passed at that stage. Independent review and the full relevant checks of the public plan and its consumers on the same revision remain open.

The earlier required-slot check accepted any error naming `target`. Geometry’s `furnitureRelations.ts` could pass an unknown relation to `environmentFurnishing.ts` as a missing dependency. For an omitted required model `environmentLayout.ts` could also read the type of an absent part after `environmentInput.ts` had diagnosed it. The revised cases in `src/internal/test/declarationFaults.test.ts` require exactly one finding at `target.relation.type` or `target.model`, preservation of the other piece and the neighbor, and a separate causal pair for the independent cycle. These controls need execution with Geometry’s corrections.

The plan keeps a required slot for `Fixture.piece` even if its model is missing. The shared `asPartUse.ts` binding retains the missing source under `part` and keeps a supplied use unchanged. A supplied optional slot follows that same path. `selectFurnishing.ts` receives only the explicitly empty optional names and the overrides. `ENVIRONMENT_KINDS.ts` requests models for the remaining pieces after selection. `plannedRoom preserves a required slot with missing model` in `src/internal/test/declarationFaults.test.ts` expects the exact reference finding and only the neighbor and the other fixture in `environment.display`. A null source must also stay distinct from an omitted optional model. No current run establishes both forms and restoration through the same compiler.

- satisfied: false

# src/templates/room/AutoMovieEnvironmentRoom.ts#AutoMovieEnvironmentRoom.roomSpace

## @evidence .agents/skills/contracts/clauses.md#api-composition

`roomSpace` calls `src/internal/templates/declareRoomSpace.ts`, which uses only the public `Fixture.placementSet` and `Space.compose` and assigns `openings` as given. The catalog case varies `layout`, `openings` and `children`. `src/internal/test/editedSpaces.test.ts` now adds, removes and reorders pieces, checks the `id` and reads an unknown reference reported beside a sound piece.

In earlier checks the requested membership survived insertion, removal and reordering. The sound piece remained available beside an unknown reference.

`pieces` reach the common use binding in `Fixture.placementSet` before `Space.compose` receives the ordered places, layout and children. The template attaches openings without deriving cuts or resolving paths. The earlier mapping could stop on a missing part. `asPartUse.ts` now keeps the missing value on the use. In `bindPartSpace.ts` a child definition carries the prefix `children[i].space`. A replacement space carries `children[i].repeat.byKey[key].space`. The missing source belongs to `places[j].use.part` or `openings[j].use.part` beneath that prefix. This differs from the furnishing model lookup at `pieces.target.model` in a planned room. The `editedSpaces.test.ts` case supplies an unknown reference. There is no observation for an absent part through the changed binding or for the nested consumer in `packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts` on this revision.

- satisfied: false
