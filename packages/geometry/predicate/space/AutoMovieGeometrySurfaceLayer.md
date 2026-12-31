# src/space/AutoMovieGeometrySurfaceLayer.ts#AutoMovieGeometrySurfaceLayer.IPrepared.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A viewer asks how deep the matter lies over each corner at one second. [read](../../src/space/AutoMovieGeometrySurfaceLayer.ts) takes the tracks that [prepareSurfaceLayer](../../src/internal/surface-marks/prepareSurfaceLayer.ts) has noted. Matter that is laid, cut by a solid or leaves by itself is read in the same way.

[prepareStagedLayers](../../../render/src/internal/surface-marks/prepareStagedLayers.ts) in Render is the caller and draws the matter. Nothing flows here from corner to corner, as the documentation states.

`src/space/AutoMovieGeometrySurfaceLayer.test.ts#keeps what a passing blade leaves under it` and `src/space/AutoMovieGeometrySurfaceLayer.test.ts#gets thinner everywhere by what leaves without a solid, and no more than lies there` read both kinds of change. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A probe reads depths alone. A corner whose depth never changes is copied without a search, and a layer without any change needs no search at all.
- Shape construction: Not applicable. Corners, normals and triangles stay with the preparation, and a probe builds none.
- Spatial queries: Not applicable in space. In time, [prepareSurfaceClock](../../src/internal/surface-marks/prepareSurfaceClock.ts) finds the row once for all corners, and each corner that changes takes one binary search.
- Coupling: Reviewed and applied. Matter that leaves by itself thins every depth by one share, so one factor for each row stands for all corners.
- Numerical decisions: Reviewed. A row counts from its own second on, and a probe outside the clock takes its nearest end. A span of time that overflows is divided from halved numbers.
- Approximation: Reviewed. The depth is even between two rows, as the documentation states, so nothing is fitted. The output is rounded to Float32, by at most `2^-24` of each depth.

With `c` corners, of which `d` change, `k` rows that change and `w` rows in which matter leaves, a probe takes one search of at most `2k` seconds, at most two of `w` rows, `d` searches of tracks and `c` copies or products. Drying writes `w` factors. One key for each corner and row would be `w * c`.

`src/internal/surface-marks/prepareSurfaceLayer.test.ts#the retained layer integrates to the deposit less each loss with distant faces omitted` compares five seconds with stated volumes. `src/space/AutoMovieGeometrySurfaceLayer.test.ts#gets thinner everywhere by what leaves without a solid, and no more than lies there` states the depths after each loss. `src/internal/surface-marks/prepareSurfaceLayer.test.ts#matter that leaves between deposits thins every corner as row by row, also after all of it left` compares nine rows and the seconds between them with depths that are multiplied row by row. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader owns its depths, rows and seconds and reads nothing of the inputs. Each probe allocates only its output, so a caller may change what it gets, and probes in any order agree.

A changed surface, patch, deposit, solid or second needs a new preparation. An appearance is not read.

`src/space/AutoMovieGeometrySurfaceLayer.test.ts#reuses prepared rows across read probes with boundary clamping, zero source rereads and edit/undo parity` counts reads of the corners after the preparation and compares a restored depth with the first one. `src/internal/surface-marks/prepareSurfaceLayer.test.ts#the retained layer integrates to the deposit less each loss with distant faces omitted` changes a second behind a prepared reader. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySurfaceLayer.ts#AutoMovieGeometrySurfaceLayer.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [prepare](../../src/space/AutoMovieGeometrySurfaceLayer.ts) a surface, what lies on it, what is laid later and the solids that pass. It gets the part of the surface that ever bears matter, a reader of its depths and the volumes laid and taken. [prepareSurfaceLayer](../../src/internal/surface-marks/prepareSurfaceLayer.ts) reads no name of a matter. Snow, foam and plaster differ in the stated depth, volume and repose.

[prepareStagedLayers](../../../render/src/internal/surface-marks/prepareStagedLayers.ts) in Render is the caller. A flow of the matter with time and forces belongs to Physics and is not solved here.

`src/space/AutoMovieGeometrySurfaceLayer.test.ts#lays down exactly its volume, no steeper than its repose`, `src/space/AutoMovieGeometrySurfaceLayer.test.ts#keeps what a passing blade leaves under it` and `src/space/AutoMovieGeometrySurfaceLayer.test.ts#lies on a wall only where it sticks` serve unrelated uses. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Without a patch, deposit or solid nothing is read. The search for the nearest face is built for the first place that needs one, the grid of corners for the first neighbourhood and the reader of slopes for the first heap. Areas are calculated because the volumes are results.
- Shape construction: Reviewed and applied. [weldSurface](../../src/internal/surface-marks/weldSurface.ts) joins corners at one place. [divideNear](../../src/internal/surface-marks/divideNear.ts) halves edges only near what is laid or passes, and to half of a thin width only close to that sheet or rod. Only triangles that ever bear matter are returned.
- Spatial queries: Reviewed and applied. Each triangle asks one hierarchy of the joined boxes once. [prepareCorners](../../src/internal/surface-marks/prepareCorners.ts) gives the corners near a box or a place, and the lower number wins a tie. [spreadMatter](../../src/internal/surface-marks/spreadMatter.ts) finds heaps that overlap in cells as wide as their reach, and compares up to 27 heaps directly.
- Coupling: Reviewed and applied. Round patches and deposits that can overlap share one repose. A patch keeps its depth and gets a flatter rim, and a track keeps its volume and gets wider. Radii only grow and the heaps are finitely many, so the widening ends. Within a row, deposits come before solids and these before what leaves.
- Numerical decisions: Reviewed. The weights of a cap are divided by their sum over the areas, so a deposit holds its volume whatever the triangles are. The factor of drying is written to the corners when it falls below `1e-100`, far above the least normal number.
- Approximation: Reviewed. The heaps are laid by a bound for an even surface, and [prepareSteepness](../../src/internal/surface-marks/prepareSteepness.ts) measures the result along every edge. A slope that stands above the repose by more than the turn that [VISUAL_APPROXIMATION_POLICY](../../src/internal/visual-tolerance/VISUAL_APPROXIMATION_POLICY.ts) allows, 0.5 degrees, is an error with its value. Solids are read only in the rows that the caller gives, and [preparePassingParts](../../src/space/AutoMovieGeometrySurfaceMarks.ts) tells how close these have to be.

The bound on the slope is derived in [spreadMatter](../../src/internal/surface-marks/spreadMatter.ts). A cap of the volume `V` and the radius `R` is steepest at its rim, by `4V / (PI * R^3)`. The slopes of all heaps at a point add up to at most those of one heap and its neighbours. Two heaps of the radii `R` and `S` are neighbours within `sqrt(R^2 + S^2 + R * S)`.

A border, a bend and an uneven division are outside this bound, so the slope is measured along the edges of every triangle that a heap changes. A depth that nowhere rises steeper than a slope differs by no more than that between two corners. So an excess along an edge is always a fault of the matter and never one of the triangles.

The measure read the plane of each triangle before. At the tip of a cone that plane is up to `sqrt(2)` steeper than the cone, so every round patch that comes to a tip was an error. A right triangle has an edge within 22.5 degrees of every direction when its short sides are equal. Between these directions a triangle can stand up to 8 percent steeper than its edges, and more when it is narrow. The documentation states the error for the slope along an edge and says that triangles can stand steeper, so this is outside of what the operation promises.

The volume of a cap is the sum over its corners. On right triangles whose longest edge is a third of the radius this sum is less than the true volume by at most 1/81, which steepens a lone deposit by at most 0.36 degrees. Between two rows no slope is greater than at both of them. An excess is told and not repaired, because the place and the volume are stated by the caller. Triangles at a corner that a solid cut, or that is too steep for a patch, are left out, because the matter ends in a step there.

[clearAlong](../../src/internal/surface-marks/clearAlong.ts) gives the depth that stays free of a solid. It asks only for the first crossing of a line, where every crossing with the whole solid was found and sorted before. This depth does not depend on the matter. So a solid that rests casts one line for each corner that it meets, and is passed over until a deposit raises a depth.

With `r` active rows of `n`, only `r` rows are made and sorted. The slope check reads each triangle at a changed corner once in each row with a deposit.

`src/space/AutoMovieGeometrySurfaceLayer.test.ts#lays down exactly its volume, no steeper than its repose` integrates the volume and compares the peak with a closed form, but does not read the slope. `src/internal/surface-marks/prepareSurfaceLayer.test.ts#a uniform layer on a large triangle keeps the normal, volume and loss fraction` goes up to `1e90` m. `src/space/AutoMovieGeometrySurfaceLayer.test.ts#reads only the active rows of sparse deposits in declaration order` counts reads of places.

`src/internal/surface-marks/prepareSurfaceLayer.test.ts#round patches rise to a tip at the repose, and near ones share it` reads the peaks and the slope along every edge. `src/internal/surface-marks/prepareSurfaceLayer.test.ts#a deposit that the border of a surface leaves too steep is told, and one within it is not` holds the error against that slope. `src/internal/surface-marks/prepareSurfaceLayer.test.ts#the told slope is the steepest edge, and it is told only beyond half a degree above the repose` does so at five distances from the border and compares the told value. `src/internal/surface-marks/prepareSurfaceLayer.test.ts#a thin blade that rests in matter leaves a groove along its whole length` looks for the groove at each centimetre. `src/internal/surface-marks/prepareSurfaceLayer.test.ts#a solid that rests takes off as much as one that is read anew in each row` has a later deposit under the solid. `src/internal/surface-marks/prepareSurfaceLayer.test.ts#tracks that cross and a deposit on a round patch stay within the repose and keep their volume` has heaps of several tracks that overlap, and `src/internal/surface-marks/prepareSurfaceLayer.test.ts#matter that dries while solids pass keeps the balance of its volume in every row` adds drying.

`src/internal/surface-line/meetSurfaceLine.test.ts#a line through many layers works out the normal of its first triangle alone` and `src/internal/mesh-ray-query/meshRayPruning.test.ts#a nearest query through 100 stacked layers visits one leaf in either direction` count what a line reads. All cases of `prepareSurfaceLayer.test.ts` and the first of these two passed, the others have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One request makes one welded surface, at most one search for the nearest face, one hierarchy of boxes, one division, one grid of corners and one reader of slopes. The point that receives a deposit is found once and serves both the widths and the division. A solid is prepared once for all its lines, and what it leaves free is kept while it rests.

Any changed input needs a new preparation, because an early deposit can change every later depth. Nothing is kept between requests, so an undo equals a fresh result. An appearance or a density is not read. No hierarchy outlives the preparation, so none is refitted.

`src/internal/surface-marks/prepareSurfaceLayer.test.ts#the retained layer integrates to the deposit less each loss with distant faces omitted` counts one read of each coordinate. `src/space/AutoMovieGeometrySurfaceLayer.test.ts#reuses prepared rows across read probes with boundary clamping, zero source rereads and edit/undo parity` compares edits and undo. `src/internal/surface-marks/prepareSurfaceLayer.test.ts#a solid that rests is asked once for each corner, however long it rests and also after a deposit` counts the lines of a resting solid. Both cases of `prepareSurfaceLayer.test.ts` passed, the other has not been run on this revision, and independent review is outstanding.

- satisfied: true
