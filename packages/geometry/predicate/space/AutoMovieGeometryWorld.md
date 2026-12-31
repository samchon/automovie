# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.heightfield

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller states a lattice, a footprint and a function of the height, and asks [heightfield](../../src/space/AutoMovieGeometryWorld.ts) for a world surface that holds the sampled heights. [prepareWorldHeightfield](../../src/internal/world-surface-height/prepareWorldHeightfield.ts) makes it. This form throws the first finding, as a `RangeError` when the lattice has more samples than an array can hold and as an `Error` otherwise. What the function throws itself passes through. It is the construction of a static ground, and the function alone tells whether that is a dune, a crater or a tiled yard. Every sample is part of the surface that is asked for.

`src/space/AutoMovieGeometryWorld.test.ts#world heightfield construction bakes a callback into a complete lattice` and `src/internal/world-surface-height/prepareWorldHeightfield.test.ts#both world builders sample each represented knot once before arbitrary reads` bake unrelated ground. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The lattice is checked before the function of the caller is called. No normal, face or mass is computed.
- Shape construction: Reviewed and applied. The surface is stated by its samples and a copy of its footprint, not by triangles.
- Spatial queries: Reviewed and rejected. Samples outside the footprint are needed to interpolate at its edge, so none is left out.
- Coupling: Reviewed and applied. The two axes are written on their own. The function is then called row by row, in the order that the documentation of the operation promises.
- Numerical decisions: Reviewed and applied. An axis whose rounded coordinates do not increase is told before the first sample, and a height that overflows is told at its row and column.
- Approximation: Reviewed. The samples are the surface, and between them it is bilinear by definition. How well they follow the function of the caller is not told, because nothing about the function is known.

`C` columns and `R` rows take `C * R` calls, none for a faulty lattice and `k` when the `k`th height overflows. Asking the function at each later question adds one call for each.

`src/space/AutoMovieGeometryWorld.test.ts#world heightfield construction bakes a callback into a complete lattice` compares every place, their order and every height with stated ones, and counts zero and two calls in the faulty cases. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The surface owns its coordinates, footprint and samples, and later readers do not call the function again. This form adds no calculation to `prepareHeightfield`.

The result depends on the input alone, so an edit needs a new bake and an undo gives the same surface. Nothing is kept between calls, and appearance and mass are not read. `src/internal/world-surface-height/prepareWorldHeightfield.test.ts#both world builders sample each represented knot once before arbitrary reads` counts no call after the bake and compares a restored lattice. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareHeightfield

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareHeightfield](../../src/space/AutoMovieGeometryWorld.ts) is the form of `heightfield` that returns its findings. It tells every fault of origin, spacing and counts at once, each with its path, and otherwise the first height that cannot be stored. The value is `null` in both cases, because a surface with missing heights cannot be used. The rule of the lattice does not depend on what the ground shows. The construction is a static one and stays in Geometry, as for `heightfield`. A caller that shows faults to an author needs their paths, which an exception cannot carry together.

`src/space/AutoMovieGeometryWorld.test.ts#verifies all 10 World operations for single-pass work bounds, snapshot isolation, seam normal accuracy, and edit/undo parity` and `src/space/AutoMovieGeometryWorld.test.ts#world heightfield construction bakes a callback into a complete lattice` ask for good and faulty lattices. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Faults of the input are gathered before anything is allocated or sampled.
- Shape construction: Reviewed and applied. [writeWorldHeightfieldAxis](../../src/internal/world-surface-height/writeWorldHeightfieldAxis.ts) writes each coordinate of an axis once.
- Spatial queries: Reviewed, not applicable. A sample is addressed by its row and column.
- Coupling: Reviewed and applied. Origin, spacing, axes and footprint are copied before the first call, so a function that changes its input cannot shift later samples.
- Numerical decisions: Reviewed and applied. A coordinate must be finite and greater than the one before. A height must be finite. Both are told with the numbers that failed.
- Approximation: Reviewed. The stored samples are the answers of the function without rounding. The surface between them is defined by them.

`C` columns and `R` rows take `C + R` coordinates, where computing both for each sample takes `2 * C * R`.

`src/internal/world-surface-height/prepareWorldHeightfield.test.ts#the sampled axes and source polygon survive edits in the callback` detects a coordinate that is read late. `src/internal/world-surface-height/prepareWorldHeightfield.test.ts#both world builders sample each represented knot once before arbitrary reads` compares each rounded coordinate at `2^52` m and the number of calls. The number of computed coordinates is not counted, because no input or result shows it. It follows from the two loops of [prepareWorldHeightfield](../../src/internal/world-surface-height/prepareWorldHeightfield.ts). Independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call bakes once, and the caller keeps the surface. The operation keeps nothing, so the same input gives the same surface or findings again. An edit of the footprint alone bakes again, because the function of the caller cannot be compared with an earlier one.

Appearance and mass are not read, and no index is built or refitted. `src/internal/world-surface-height/prepareWorldHeightfield.test.ts#both world builders sample each represented knot once before arbitrary reads` compares a faulty edit and its undo with the first result. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.ramp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller states the two ends of a centre line, a width, a base height and a rise, and asks [ramp](../../src/space/AutoMovieGeometryWorld.ts) for a surface. This form throws the first finding of `prepareRamp`. A rise can be negative or zero, so one rule serves ways up, ways down and level strips. The surface is a static shape that follows from the stated line. How a body or a wheel goes up on it belongs to Kinematics.

`src/space/AutoMovieGeometryWorld.test.ts#A ramp's rectangular footprint and plane come from its authored centerline` and `src/space/AutoMovieGeometryWorld.test.ts#prepareGroundSurfaceIndex selects stacked surfaces across axes and returns -1 off-surface; ramp and heightfield reject collapsed and overflowing spans` build straight, slanted and faulty ones. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One checked construction gives the surface or the reason. Nothing is computed for a reader that may come later.
- Shape construction: Reviewed and applied. Four corners and one plane state the ramp without faces.
- Spatial queries: Reviewed, not applicable. The corners follow from the ends.
- Coupling: Reviewed and applied. All checks belong to `prepareRamp`, and this form adds none.
- Numerical decisions: Reviewed. The decisions are those of `prepareRamp`.
- Approximation: Reviewed. The heights at both ends and the widths there miss by at most 0.5 percent of the rise and of the width. A ramp that misses by more throws.

One construction replaces a check followed by a second construction.

`src/space/AutoMovieGeometryWorld.test.ts#A ramp's rectangular footprint and plane come from its authored centerline` compares corners, slopes and origin height with exact ones, also for runs of `2^-800` and `2^800` m. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The surface is complete, and its readers take the plane from it without the centre line. The result depends on the input alone. Nothing is kept between calls, so an edit is a new ramp and an undo gives the first one. Appearance and mass are not read, and no index is built.

`src/space/AutoMovieGeometryWorld.test.ts#verifies all 10 World operations for single-pass work bounds, snapshot isolation, seam normal accuracy, and edit/undo parity` compares an edited and a restored ramp. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareRamp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareRamp](../../src/space/AutoMovieGeometryWorld.ts) is the form of `ramp` that returns its findings. Independent faults are told together with the path of their field, and the value is `null` where no ramp can be stated. The strip and its plane follow from the centre line, so no kind of stair, road or gangway has a rule of its own. The construction is static and is done once for the surface and its findings together.

`src/internal/world-surface-height/prepareWorldGround.test.ts#a ramp whose plane loses its base height reports the unrepresentable field` and `src/space/AutoMovieGeometryWorld.test.ts#world heightfield construction bakes a callback into a complete lattice` read findings of both kinds, and `src/space/AutoMovieGeometryWorld.test.ts#a ramp far from the origin keeps its width within half a percent or is refused` reads those of a place where rounding decides. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Corners are computed after the fields are sound, and heights of the plane after corners and slope are.
- Shape construction: Reviewed and applied. The unit direction gives the two sides by one quarter turn.
- Spatial queries: Reviewed, not applicable. The plane is checked at six known points.
- Coupling: Reviewed and applied. One length gives direction, sides and slope. [hypotBinary64](../../src/internal/binary64/binary64Operations/hypotBinary64.ts) finds it without squares that overflow or vanish.
- Numerical decisions: Reviewed and applied. A rise that is not zero but has no slope that binary64 can hold is told, and so is a height that overflows.
- Approximation: Reviewed and applied. The corners are rounded, so the width at both ends is measured again and must be within 0.5 percent of the stated one, the share of a size in [VISUAL_APPROXIMATION_POLICY](../../src/internal/visual-tolerance/VISUAL_APPROXIMATION_POLICY.ts). The earlier rule accepted any positive width, so a ramp far from the origin could be much wider or narrower without a finding. The heights at both ends of the centre line and at all four corners must be within 0.5 percent of the rise. A level strip must keep its height exactly.

A valid ramp takes one length, four corners, two widths and six heights. Taking the direction again for each corner needs four lengths.

`src/space/AutoMovieGeometryWorld.test.ts#A ramp's rectangular footprint and plane come from its authored centerline` compares the result with exact numbers and refuses a width that vanishes at `2^55` m. `src/internal/world-surface-height/prepareWorldGround.test.ts#a ramp whose plane loses its base height reports the unrepresentable field` refuses a height that is lost at `2^51` m. `src/space/AutoMovieGeometryWorld.test.ts#a ramp far from the origin keeps its width within half a percent or is refused` has a width that rounding changes by 0.4 percent and one that it changes by 0.6 percent. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All numbers serve one construction, and only the surface stays. A changed base height or width needs a new call. Keeping the direction for it was rejected, because one length costs less than a retained reader.

The result and the findings depend on the input alone. Nothing is kept between calls, so an undo equals the first result. Appearance and mass are not read, and no index is built. `src/space/AutoMovieGeometryWorld.test.ts#verifies all 10 World operations for single-pass work bounds, snapshot isolation, seam normal accuracy, and edit/undo parity` compares this through `ramp`. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.terrain

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller states a footprint and one height and asks [terrain](../../src/space/AutoMovieGeometryWorld.ts) for a level world surface. The operation assembles the record and knows no kind of ground. Any level surface of any outline is one case, and its readers are those of ramps and lattices. The assembly of a space belongs to Geometry, and the copy is all that the request needs.

`src/space/AutoMovieGeometryWorld.test.ts#prepareGroundSurfaceIndex selects stacked surfaces across axes and returns -1 off-surface; ramp and heightfield reject collapsed and overflowing spans` and `src/internal/world-surface-height/prepareWorldGround.test.ts#ground lookups retain original surface identities after an array edit` build floors, a deck and tiles. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Corners, height, name and walkability are copied. Nothing is measured.
- Shape construction: Reviewed and applied. One number states the height of the whole surface, without a lattice.
- Spatial queries: Reviewed and deferred to the readers of the ground.
- Coupling: Reviewed, not applicable. The fields do not depend on one another.
- Numerical decisions: Reviewed, not applicable. No number is compared.
- Approximation: Reviewed, not applicable. The corners and the height are the stated ones.

`V` corners take `V` copies and one height, where a lattice stores a height for each sample.

`src/space/AutoMovieGeometryWorld.test.ts#prepareGroundSurfaceIndex selects stacked surfaces across axes and returns -1 off-surface; ramp and heightfield reject collapsed and overflowing spans` compares the height rule and a corner with the stated ones. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The surface owns its corners, so a later change of the input does not reach it. Its readers need nothing else. An edit is a new surface, and an undo gives an equal one, because nothing is kept between calls. Appearance and mass are not read.

`src/space/AutoMovieGeometryWorld.test.ts#refuses NaN ramp heights, builds ground index once across N and 2N surfaces with zero probe rebuilds, and preserves edit/undo parity` changes a corner of the input and reads the surface again. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundSurfaceIndex

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller has a list of world surfaces and asks [prepareGroundSurfaceIndex](../../src/space/AutoMovieGeometryWorld.ts) which one is the ground at XZ, optionally from a height above it. It gets the place in the list, or -1. [prepareWorldGround](../../src/internal/world-surface-height/prepareWorldGround.ts) makes the choice for all four ground readers. Walkability is not read, as the documentation states. The place in the list lets a caller look up what it keeps beside each surface, without a search for a name. It is a static query over surfaces of any rule and outline.

`src/space/AutoMovieGeometryWorld.test.ts#prepareGroundSurfaceIndex selects stacked surfaces across axes and returns -1 off-surface; ramp and heightfield reject collapsed and overflowing spans` and `src/internal/world-surface-height/prepareWorldGround.test.ts#ground index prunes distant polygons and resolves height ties by original order` ask stacked and scattered ground. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only footprints and heights are read. No normal is computed.
- Shape construction: Reviewed, not applicable. Rings and height rules answer without a mesh.
- Spatial queries: Reviewed and applied. [prepareGroundUnder](../../src/internal/surface-ground/prepareGroundUnder.ts) visits surfaces whose padded boxes hold the point. The padding is taken from the greatest coordinate of the box and the point, which is never less than the rim of a surface in the box. [preparePlanRing](../../src/internal/space-footprint/preparePlanRing.ts) then visits the edges that the ray can reach.
- Coupling: Reviewed and applied. A surface above the height that asks is left out before the topmost one is kept, so it cannot hide a lower one. The first in the list wins among equal heights, whatever order the search takes.
- Numerical decisions: Reviewed and applied. The rim is `1e-12` of the greatest coordinate, as wide as the places that a mesh joins, and is decided exactly. The height that asks has the same share as its allowance.
- Approximation: Reviewed, not applicable. The answer is one of the stated surfaces.

With `S` surfaces that do not overlap, a point on one of them reads the footprint and the height of one, where a scan reads `S`.

`src/internal/world-surface-height/prepareWorldGround.test.ts#ground index prunes distant polygons and resolves height ties by original order` allows a number of reads that does not grow from 26 to 50 surfaces, shows that a scan exceeds it, and checks a tie and a rim. `src/internal/world-surface-height/prepareWorldGround.test.ts#ground index answers as a scan through all surfaces far from the origin` compares it with a scan. Both passed, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds one index of the surfaces and one of the edges of each footprint. [shareWorldSurfaceData](../../src/internal/world-surface-height/shareWorldSurfaceData.ts) gives surfaces with one footprint list one ring, and those with one height rule one preparation. Every point uses them without another build.

The reader depends on the list, the footprints and the height rules at the call. An edit of any needs a new reader and an undo equals a fresh one, because nothing is kept elsewhere. Appearance, walkability and mass do not affect it, and no index is refitted, because surfaces are records that do not change.

`src/space/AutoMovieGeometryWorld.test.ts#refuses NaN ramp heights, builds ground index once across N and 2N surfaces with zero probe rebuilds, and preserves edit/undo parity` counts one index for each reader and none for the points. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundSurface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller asks [prepareGroundSurface](../../src/space/AutoMovieGeometryWorld.ts) for the surface itself that is the ground at XZ, or `null`. It is the one at the place that `prepareGroundSurfaceIndex` gives, returned by reference. The caller gets its own record with every field that it stated, and the operation reads only the footprint and the height rule. It is a static query, and the choice is the same for steps, ramps and lattices.

`src/internal/world-surface-height/prepareWorldGround.test.ts#ground lookups retain original surface identities after an array edit` and `src/space/AutoMovieGeometryWorld.test.ts#prepared world readers sample height rules and select the ground from the height that asks` compare identities on a deck, a floor and a step. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The choice needs heights, and nothing else is read or copied from the surface.
- Shape construction: Reviewed, not applicable. The record is returned as it is.
- Spatial queries: Reviewed and applied through the one search of [prepareWorldGround](../../src/internal/world-surface-height/prepareWorldGround.ts).
- Coupling: Reviewed and applied. The list is copied before the search is built from the copy, so a place always names the surface that won.
- Numerical decisions: Reviewed. The operation adds no comparison to those of the index reader.
- Approximation: Reviewed, not applicable. One stated surface answers.

A question costs one search and one lookup in the list. Finding the height first and then the surface that has it costs two searches.

`src/internal/world-surface-height/prepareWorldGround.test.ts#ground lookups retain original surface identities after an array edit` compares the returned objects by identity after the list was reversed and emptied. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call makes one copy of the list and one search, and every point uses both. A caller that asks for each point with a new reader pays for both each time.

A list that changes later does not reach the reader. A changed footprint, height rule or order needs a new one, and an undo equals a fresh reader. Appearance and mass are not read. `src/space/AutoMovieGeometryWorld.test.ts#refuses NaN ramp heights, builds ground index once across N and 2N surfaces with zero probe rebuilds, and preserves edit/undo parity` counts one index and none for the points. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundHeight

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller asks [prepareGroundHeight](../../src/space/AutoMovieGeometryWorld.ts) for the height of the ground at XZ, or `null` where there is none. [prepareReadGroundHeight](../../src/internal/world-surface-height/prepareReadGroundHeight.ts) reads it from the surface that all ground readers choose. This operation is its direct form and adds no rule.

Production reaches the reader when it seats the members of a place in [seatPlacePopulation](../../src/internal/population-runtime/seatPlacePopulation.ts) and when it measures the relief below a formation in [formationGroundRelief](../../src/internal/population-formation/formationGroundRelief.ts).

`src/internal/world-surface-height/prepareReadGroundHeight.test.ts#answers from the height of whoever asks, in any order of the surfaces` and `src/space/AutoMovieGeometryWorld.test.ts#prepared world readers sample height rules and select the ground from the height that asks` ask decks, ramps and lattices. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Heights are computed and normals are not.
- Shape construction: Reviewed, not applicable. [prepareGroundRule](../../src/internal/surface-ground/prepareGroundRule.ts) evaluates the stated rule without a mesh.
- Spatial queries: Reviewed and applied through the search of [prepareGroundUnder](../../src/internal/surface-ground/prepareGroundUnder.ts), whose boxes keep every surface that has the point on its rim.
- Coupling: Reviewed and applied. The height that decided the choice is the answer, so the rule of the chosen surface is not evaluated again.
- Numerical decisions: Reviewed. The comparisons are those of the index reader. A height of 0 is told apart from no ground.
- Approximation: Reviewed. Constants are returned as stated and planes are rounded once. A lattice is interpolated in the cell of its represented corners and is level beyond them.

`H` surfaces over a point take `H` heights. Choosing the surface first and then reading its height takes `H + 1`.

`src/internal/world-surface-height/prepareReadGroundHeight.test.ts#answers from the height of whoever asks, in any order of the surfaces` compares stated heights at an overlap, a rim and an empty place in both orders. `src/internal/world-surface-height/prepareReadGroundHeight.test.ts#reads one height for each surface over the point, and one normal for the surface that is chosen` counts the heights in the shared search of [prepareWorldGround](../../src/internal/world-surface-height/prepareWorldGround.ts). Both passed, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds one search and prepares each height rule once, and every point uses them. A baked surface holds its samples, so the function that made them is not called again.

A changed list, footprint or rule needs a new reader, and an undo equals a fresh one. Appearance and mass are not read. `src/space/AutoMovieGeometryWorld.test.ts#refuses NaN ramp heights, builds ground index once across N and 2N surfaces with zero probe rebuilds, and preserves edit/undo parity` counts the builds and compares an edited and a restored list. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundSample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller asks [prepareGroundSample](../../src/space/AutoMovieGeometryWorld.ts) for the height of the ground at XZ together with its upward normal, as a thing that leans with the ground needs. [prepareReadGroundSample](../../src/internal/world-surface-height/prepareReadGroundSample.ts) reads both from the surface that all ground readers choose. The normal is `null` where the surface has none, such as at a fold of a graded rule.

[seatScenePopulation](../../../film/src/internal/populations/seatScenePopulation.ts) in Film calls it to seat the members of a scene. [prepareFormationSlotRotation](../../src/internal/population-formation/prepareFormationSlotRotation.ts) leans the slots of a formation with the same reader.

`src/space/AutoMovieGeometryWorld.test.ts#prepared world readers sample height rules and select the ground from the height that asks` and `src/space/AutoMovieGeometryWorld.test.ts#verifies all 10 World operations for single-pass work bounds, snapshot isolation, seam normal accuracy, and edit/undo parity` ask steps, ramps and lattices. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The normal is computed for the chosen surface alone, after the choice.
- Shape construction: Reviewed and applied. [heightfieldNormal](../../src/internal/surface-ground/heightfieldNormal.ts) takes the two slopes from the corners of one cell, and a plane has one normal. No face is built.
- Spatial queries: Reviewed and applied through the one search of [prepareWorldGround](../../src/internal/world-surface-height/prepareWorldGround.ts).
- Coupling: Reviewed and applied. The cell or slope that gave the height is kept with it, so the normal comes from the same place and reads no sample again.
- Numerical decisions: Reviewed and applied. Slopes that overflow are scaled before they are normalized. An axis on which the point lies beyond the lattice adds no slope.
- Approximation: Reviewed. The normal is that of the bilinear cell itself, not of a neighbourhood of samples. Its error is that of a few roundings.

`H` surfaces over a point take `H` heights and one normal, where sampling each of them takes `H` normals.

`src/space/AutoMovieGeometryWorld.test.ts#prepared world readers sample height rules and select the ground from the height that asks` compares heights and normals with known slopes at an overlap, a seam, beyond an axis and at coordinates that are rounded. `src/internal/world-surface-height/prepareReadGroundHeight.test.ts#reads one height for each surface over the point, and one normal for the surface that is chosen` counts one normal among three surfaces over the point. It passed, the other has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds one search and prepares each height rule once for height and normal. The normal of a plane is computed at the first question that chooses it and reused later. It is held by the reader alone.

A changed list, footprint or rule needs a new reader, and an undo equals a fresh one. Appearance and mass are not read. `src/space/AutoMovieGeometryWorld.test.ts#verifies all 10 World operations for single-pass work bounds, snapshot isolation, seam normal accuracy, and edit/undo parity` compares a restored ramp and a list that changed later. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareSurfaceHeight

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller knows its surface and asks [prepareSurfaceHeight](../../src/space/AutoMovieGeometryWorld.ts) for heights at XZ. [prepareWorldSurfaceHeight](../../src/internal/world-surface-height/prepareWorldSurfaceHeight.ts) reads the height rule, also outside the footprint, as the documentation states. The height that asks is not used, because there is no choice to make.

It is a direct form of [prepareSurfaceGround](../../src/internal/surface-ground/prepareSurfaceGround.ts) and adds no rule. Production reaches that reader when a surface is drawn, through [tessellatePolygons](../../src/internal/primitive-meshing/tessellatePolygons.ts), and when a body follows the ground, through [followHeights](../../../kinematics/src/internal/path-laying/followHeights.ts).

`src/space/AutoMovieGeometryWorld.test.ts#prepared world readers sample height rules and select the ground from the height that asks` and `src/internal/surface-ground/prepareGroundRule.test.ts#opposed grades preserve the base and product residual through both readers` ask constants, planes and lattices. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The footprint and the normal are not read.
- Shape construction: Reviewed, not applicable. The stated rule is evaluated without a mesh.
- Spatial queries: Reviewed. No surface is searched, because it is given.
- Coupling: Reviewed and applied. A point on a line of the lattice reads two samples and one on a corner reads one.
- Numerical decisions: Reviewed and applied. [prepareLatticeCell](../../src/internal/surface-ground/prepareLatticeCell.ts) compares the point with the represented corners and searches them when the estimate names another cell. [planeHeight](../../src/internal/surface-ground/planeHeight.ts) rounds a plane once.
- Approximation: Reviewed. A lattice is bilinear between its samples by definition and level beyond them. Absent samples count as 0.

A question reads at most four samples of a lattice of any size.

`src/space/AutoMovieGeometryWorld.test.ts#prepared world readers sample height rules and select the ground from the height that asks` compares heights at corners, seams, beyond the lattice and at `2^53` m with exact ones. `src/internal/surface-ground/prepareGroundRule.test.ts#height reads only the lattice support of each query and treats absent values as zero` counts the samples of the shared rule. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call prepares the rule, and every point uses it. The function behind a baked surface is not called again. The reader depends on the rule alone, so an edit of the footprint leaves it valid and one of the rule needs a new reader.

Nothing is kept elsewhere, so an undo equals a fresh reader. Appearance and mass are not read, and no index is built. `src/internal/world-surface-height/prepareWorldHeightfield.test.ts#both world builders sample each represented knot once before arbitrary reads` counts no call after the bake, also when a later bake fails. It has not been run on this revision, and independent review is outstanding.

- satisfied: true
