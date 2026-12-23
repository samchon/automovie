# Environments

Declare every place a production stages through the environment SDK, with its dimensions, openings, contents and their relations. Read the installed declarations' JSDoc for supported inputs and relations. The compiler resolves seeds, placement, support and clearance.

## Choosing the source

Choose each piece's source by what defines it:

| Defined by | Source |
| --- | --- |
| Its numbers | An installed declaration that takes those dimensions, such as an archetype, room kit or terrain recipe |
| A rule | An installed declaration that seeds, scatters or counts pieces |
| Its looks | Commission via [Sources](sources.md), [Diffusion](diffusion/SKILL.md) or [Crafting](crafting/SKILL.md) |

A builder or a seeded rule keeps the set deterministic and lets the environment check its support. A commissioned form placed as one piece by relation keeps both.

## Placing by relation

Place each piece by the relation that states the intent, such as resting on another piece, standing against a wall or meeting a named anchor. The installed declarations define the relations.

Type a coordinate only when no relation states the intent. A relation keeps its meaning when a reseeded model changes size, and a coordinate does not.

## One occurrence, then many

1. Build one occurrence of the room, stand or group.
2. Settle each piece's `support` finding under [support](#support).
3. Settle each `clearance` finding under [clearance](#clearance).
4. Capture its look under [visual debugging](../visual-debugging/SKILL.md).
   - First capture every view its spaces publish, then the shot camera.
5. Repeat it through an installed declaration that repeats pieces over an area, a row or listed places.

Merge the published views first and the production's own views after them, so a production view with the same name replaces the published one. Select every published view by its name in the capture's `views`. Where a space publishes no pose for a view, inspect that part of the space from a view of your own.

## Support

The `support` findings refuse nothing, because a piece can be meant to fly. The report measures each piece against the surfaces it knows. Read what each verdict means in the installed declaration. The check ends when every piece is carried as the scene intends:

- Give a piece that nothing carries a support, a relation or a note on flight.
- When the scene carries a piece in a way the report does not measure, such as by a bracket, a rope or water, name that support and verify its contact under [form inspection](inspection.md#measures).
- Check that a supported piece rests on what the scene shows as its support.
- Inspect a piece that the report cannot measure in step 4's capture.

## Clearance

Check each part that moves in the place, such as a door, a hatch or a crane, against the pieces near its path. The `clearance` findings cover the openings of buildings. Request the compiler's clearance check for every other part, and over the played travel when a finding rests on bounds alone. A capture alone cannot certify clearance.

| The part first meets a piece | Outcome |
| --- | --- |
| Within the played travel | Move the piece or limit the travel |
| Only beyond the played travel | Note that the part never travels that far |

To keep furnishing out of a path in a room, give the room a `keepClear` area over it.

## Refusals

Read each compiler finding at the authored field. Use the reported correction and feasible range or alternatives when supplied. When no correction keeps the intent, change the choice it depends on, such as the heading, the count or the size of the space.

## Budgets

When the compiler refuses a declaration beyond its budget, use the stated maximum and correction. Split the declaration only where the budget applies to each part.
