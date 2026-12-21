# Environments

Declare a furnished room, terrain or outdoor set through the environment SDK. Declare each furnished room's dimensions, openings, furnishing roles and relations. Read the installed declarations' JSDoc for supported inputs and relations. The compiler resolves seeds, placement, support and clearance.

## Choosing the source

Choose each piece's source by what defines it:

| Defined by | Source |
| --- | --- |
| Its numbers | A dimensioned archetype, room kit or terrain recipe |
| A rule | Seeded terrain `noise`, terrain `woods` or kit count |
| Its looks | Commission via [Sources](sources.md), [Diffusion](diffusion/SKILL.md) or [Crafting](crafting/SKILL.md) |

A builder or a seeded rule keeps the set deterministic and lets the environment check its support. A commissioned form placed as one piece by relation keeps both.

## Placing by relation

Place each piece by the relation that states the intent, from those the builders' JSDoc defines:

- a furnishing relation in a room or kit
- a named anchor in the item's `at`, such as table `stack` or a terrain amenity
- a terrain pad or the start or end frame of a terrain path

Type a coordinate only when no relation states the intent. A relation keeps its meaning when a reseeded model changes size, and a coordinate does not.

## One occurrence, then many

1. Build one occurrence of the room, stand or group.
2. Settle each piece's `support` finding under [support](#support).
3. Settle each `clearance` finding under [clearance](#clearance).
4. Capture its look under [visual debugging](../visual-debugging/SKILL.md).
   - First capture each interior from its stations, then the shot camera.
5. Repeat it through a kit count, woods outline or instance set.

Merge the published station views first and the production's own views after them, so a production view with the same name replaces the station view. Select `station/<space>/<station>` in the capture's `views` for every station the space publishes. A station without a pose has no view, so inspect the part of the room it would show from a fixed view.

## Support

The `support` findings refuse nothing, because a piece can be meant to fly. Each piece is measured against the walkable surfaces and its neighbours' faces, such as a seat, a shelf or a ceiling's underside. A `floating` or `sunk` finding is therefore a real gap. Settle each state by its outcome. The check ends when every piece has one:

| State | Outcome |
| --- | --- |
| `declared` | None here; prop placement validation judges the piece |
| `floating`, `sunk` | Add support, a relation or a note on flight |
| `resting`, `wall-borne` | None; the piece is supported |
| `hanging` | None; the piece hangs from a measured underside |
| `unresolved` | Inspect step 4's capture if no rest extent can be measured |

## Clearance

Each clearance finding names a door, gate or lift leaf and a piece it meets. An `exact` finding gives `blockedAt`, the travel from closed at which they first meet. It is in radians for a swinging leaf and metres for a sliding one. A bounds overlap alone leaves the contact undecided. Request the compiler's clearance check over the played travel. A capture alone cannot certify it.

| Beats play the leaf | Outcome |
| --- | --- |
| To `blockedAt` or past it | Move the piece or limit the swing |
| Short of `blockedAt` | Note that the leaf never opens that far |

To keep furnishing out of a swing, give the room a `keepClear` area over it.

## Refusals

Read each compiler finding at the authored field. Use the reported correction and feasible range or alternatives when supplied.

| Refused | Value |
| --- | --- |
| A piece in another piece or a `keepClear` area | `fix`: nearest clear origin |
| A piece outside the room | Use the origin range or turn the piece if it cannot fit at this heading |
| A count the room cannot hold | Use `feasible.maximum` for a range. If no group fits, enlarge the room or free space |
| A role the room does not furnish | `feasible`: the furnished roles |
| A `keepClear` area outside the room | `fix`: the room's bounds |

The nearest clear origin keeps the piece's heading. When the room has no clear origin at that heading, `fix` reports it.

## Budgets

The compiler refuses an instance set, a wood or a terrain lattice beyond its budget. Use the stated maximum and correction. Split an instance set only where the budget applies per set.
