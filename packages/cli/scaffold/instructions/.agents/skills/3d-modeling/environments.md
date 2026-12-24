# Environments

Declare every place a production stages through the environment SDK, with its dimensions, openings, contents and their relations.

Take a piece defined by its numbers or by a rule from an installed declaration, such as an archetype, room kit, terrain or scatter. For a piece defined by its looks, use [Sources](sources.md), [Diffusion](diffusion/SKILL.md) or [Crafting](crafting/SKILL.md).

Place each piece by the relation that states the intent, such as resting on another piece, standing against a wall or meeting a named anchor. Type a coordinate only when no relation states the intent.

## One occurrence, then many

1. Build one occurrence of the room, stand or group.
2. Settle its [support](#support) and [clearance](#clearance) findings. When no reported correction keeps the intent, change the choice it depends on, such as the heading, the count or the size of the space.
3. Inspect and correct its look in [correction rounds](../visual-debugging/correction-rounds.md), first in every view its spaces publish, then from the shot camera. Merge the published views before the production's own, so a production view of the same name replaces the published one. Where a space publishes no pose for a view, inspect it from a view of your own.
4. Repeat it through an installed declaration that repeats pieces over an area, a row or listed places.

Split a declaration beyond its budget only where the budget applies to each part.

## Support

- Give a piece that nothing carries a support, a relation or a note on flight.
- When the scene carries a piece in a way the report does not measure, such as by a bracket, a rope or water, name that support and verify its contact under [form inspection](inspection.md#measures).
- Check that a supported piece rests on what the scene shows as its support.

## Clearance

Check each part that moves in the place, such as a door, a hatch or a crane, against the pieces near its path. The `clearance` findings cover the openings of buildings. Request the compiler's clearance check for every other part, and over the played travel when a finding rests on bounds alone. A capture alone cannot certify clearance.

When a part meets a piece within the played travel, move the piece or limit the travel. When it would only beyond it, note that the part never travels that far. To keep furnishing out of a path, give the room a `keepClear` area over it.
