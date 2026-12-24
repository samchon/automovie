# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.create

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The entries are passed through in their written order and only the `environment` tag is added. References between entries, forward ones included, stay names for the compiler to resolve.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Nothing is read from the entries, so no placement, order or passage is decided here.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The test `AutoMovieArchetypeEnvironment.create.test.ts` places an entry on an anchor of a later one while keeping the source order, reports an unknown anchor with the anchors there are, and reports entries that stand on each other by naming the circle once. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.building

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Levels, rooms, openings and stairs become the building's own declarations: an opening names the two rooms its wall parts, a door is the stock hinged door bound by its `aperture` and its `leaf` joint, and a stair names the rooms it joins and its run. An exterior footprint becomes one mass. Wall and slab thickness, sill, offset, edge, elevation and the angle a door stands at each reach the declaration unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Finding the wall between two rooms, cutting it, stacking levels and dividing a flight are the compiler's. An absent elevation is left absent, so that the level follows the one below. The walls' and the floors' finishes are the author's, with an authored dull one where none is stated. A door and a passage open at the floor by definition.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The test `AutoMovieArchetypeEnvironment.building.test.ts` asks for a leaf that is one revolute panel, a window without a leaf or connector, walkable thresholds at the open door and the outdoor passage only, a flight that joins rooms, a polygon's hole and an anchor at the stated offset. Its two tables of faults cover openings, levels, rooms and stairs that cannot stand. The check of the author's finishes has not run in CI.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.lift

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The car, the landing doors and the call plate are three models of one elevator draw, tied to the shaft by the car's `entrance`, its two door joints and the plate's `call` site. Each stop is a local height or a named world anchor, and the gap, the landing depth and the rest state are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

The height of the call button is a reference to the drawn `callHeight`. The shaft's walls, pit and overhead and the landings' floor are the author's, and as thick as the author's car wall where none is stated; the shaft stands off the car by the stated gap. Travel, door slides and the check of the stops against each other belong to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The test `AutoMovieArchetypeEnvironmentLift.test.ts` asks that car, aperture and call height come from one draw, that each stop has a door set of which only the rest stop's stands open, that middle landings lie at their fraction of the rise and that sills lie on the shaft axis. It reports a gap thinner than the car's leaf, stops closer than a doorway is high and an anchor off the axis. The check of the shaft's own sizes has not run in CI.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.passage

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Both ends are anchor paths, and an end named as an opening is marked to be fitted to that opening's clear section. The form is a bridge, a ramp with an optional greatest slope, or a flight with its number of steps. Width and headroom are passed on as stated.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Direction, run, rise and slope are never worked out here, since the two landings are only names. A flight carries its admissible range, 2 steps up to the most the stair family has, as a limit for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The test `AutoMovieArchetypeEnvironment.passage.test.ts` spans two landings as a deck, a slope and steps, meets an opening square and reports an oblique approach, takes flights at both ends of the range and reports others with that range, and reports an opening end whose anchor is no opening. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.model

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The author's model, anchors, support, spaces and prop facts are handed on as one `object`; the function adds the tag.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No field is read, defaulted or changed.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The test `AutoMovieArchetypeEnvironment.model.test.ts` shares one compiled model across equal sources, publishes an authored anchor under its entry and carries it with the placement, turns a stated space with its entry, and reports a space on a leaning frame and an anchor whose rotation is no unit quaternion. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.terrain

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The author's ground, pads, paths, water, regions, holes, amenities and plantings are handed on as one `terrain`; the function adds the tag.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No field is read, defaulted or changed. Relief, graded falloff and the place of every tree are computed by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The test `AutoMovieArchetypeEnvironmentTerrain.test.ts` walks the ground and the paths but not the water, stands a plane relief at its height, supports nothing in a hole or a cut pad, returns the ground at the stated slope, and reports features that ask for different heights by naming both. For trees it asks for the stated count on the ground, apart, inside the outline and clear of the lane, and for the same wood from the same seed. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.tree

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

A tree of the archetypes becomes one species of a planting: its model, its share, its scale and the width of its trunk at breast height. A model without a name takes its species', so two kinds stand in one planting. A varied tree also gives the heights and trunks its plants may have. Where each plant stands, how it turns and how large it is are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

The trunk and the stature are references to the tree's own dimensions, and the ranges are its kind's published bands. An absent share or scale is left absent.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The test `AutoMovieArchetypeEnvironmentTerrain.test.ts` plants a disk of unvaried trees, all alike and unturned, and a wood of two species. In the wood every varied tree keeps its height and trunk in its kind's bands, and the trees turn to every quarter of the circle. The wood was reported when it last ran, because its two models shared one name; it has not run since that was corrected.

- satisfied: false
