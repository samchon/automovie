# src/space/AutoMovieGeometrySurfaceMarks.ts#AutoMovieGeometrySurfaceMarks.IPrepared.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A viewer asks how deep each moved corner lies at one second. [read](../../src/space/AutoMovieGeometrySurfaceMarks.ts) takes the tracks that [prepareSurfaceMarks](../../src/internal/surface-marks/prepareSurfaceMarks.ts) has noted and returns one depth for each number in `moved`. A dent that closes and a track that stays differ only in the stated share `keeps`.

[markShape](../../../render/src/internal/surface-marks/markShape.ts) in Render is the caller. It moves the drawn corners against their normals by these depths. Drawing stays there, and no force of a soil is solved here.

`src/space/AutoMovieGeometrySurfaceMarks.test.ts#a foot leaves the kept share of its depth, and a floor without one comes back` and `src/space/AutoMovieGeometrySurfaceMarks.test.ts#a wheel leaves a track as deep as its lowest line, and nothing in the air` read unrelated solids. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A probe reads depths alone. The running maximum of a track is built only when a share stays.
- Shape construction: Not applicable. A probe builds no corner and no triangle.
- Spatial queries: Not applicable in space. In time, [prepareSurfaceClock](../../src/internal/surface-marks/prepareSurfaceClock.ts) finds the row once for all corners. It holds only the rows at which something changes and those beside them. Each track then takes one binary search.
- Coupling: Reviewed. Corners do not depend on one another. The greater one of the depth now and the kept share of the greatest depth so far is the dent.
- Numerical decisions: Reviewed. A row counts from its own second on. Before the first change a probe gives 0, and after the last one it holds the kept share. A span of time that overflows is divided from halved numbers.
- Approximation: Reviewed. The depth is even between two rows, as the documentation states, so nothing is fitted. The output is rounded to Float32, by at most `2^-24` of each depth.

With `k` rows that change and `d` tracks of at most `h` entries, a probe takes one search of at most `3k` seconds and `d` searches of `h` entries. Replaying the presses would cast a ray for each corner and row up to the second asked.

`src/internal/surface-marks/prepareSurfaceMarks.test.ts#plastic depth follows the prepared clock across release, rewinds and edits` states the depth at five seconds in closed form, also backward in time. `src/space/AutoMovieGeometrySurfaceMarks.test.ts#a sparse press lands at its offset on the full clock` compares sparse rows with dense ones. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader owns copies of the seconds and depths that it needs and reads nothing of the inputs. Each probe allocates only its output, so a caller may change what it gets. Nothing in the reader changes with a probe, and probes in any order agree.

A changed solid, place, second, greatest depth or kept share needs a new preparation. An appearance is not read.

`src/space/AutoMovieGeometrySurfaceMarks.test.ts#reuses prepared marks with zero source rereads, clamps to [0, greatest], and preserves edit/undo parity` counts reads of the corners after the preparation and compares a restored press with the first one. `src/internal/surface-marks/prepareSurfaceMarks.test.ts#plastic depth follows the prepared clock across release, rewinds and edits` changes a second behind a prepared reader. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySurfaceMarks.ts#AutoMovieGeometrySurfaceMarks.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [prepare](../../src/space/AutoMovieGeometrySurfaceMarks.ts) a drawn surface, the places of solids over time, the greatest depth and the share that stays. It gets the surface divided where it is pressed, and a reader of its depths. [prepareSurfaceMarks](../../src/internal/surface-marks/prepareSurfaceMarks.ts) reads a solid only as a body that a line meets, so a sole, a wheel and a ball take one path. A ground of the kind `terrain` presses nothing, as the documentation states.

[markShape](../../../render/src/internal/surface-marks/markShape.ts) in Render carries whatever its corners hold over to the added ones through `middles`. How deep a solid stands comes from its motion, so no load is solved here.

`src/space/AutoMovieGeometrySurfaceMarks.test.ts#a foot leaves the kept share of its depth, and a floor without one comes back` and `src/space/AutoMovieGeometrySurfaceMarks.test.ts#a wheel leaves a track as deep as its lowest line, and nothing in the air` press unrelated solids. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Without a press no coordinate is read. When no box of a solid meets the surface, its triangles come back in their order and nothing is divided. No area, mass or load is calculated.
- Shape construction: Reviewed and applied. [divideNear](../../src/internal/surface-marks/divideNear.ts) halves the longest edge of a triangle only near a press, and all triangles at that edge with it, so no seam opens. Each triangle keeps its places and the edge to halve until it is divided. [missesThin](../../src/internal/surface-marks/missesThin.ts) asks for the finer edges of a thin width only close to the sheet or rod itself, and never where a sheet lies flat in the surface.
- Spatial queries: Reviewed and applied. Each triangle asks one hierarchy of the joined boxes once, and its parts test only the boxes that it met. One grid of [prepareCorners](../../src/internal/surface-marks/prepareCorners.ts) gives the corners near a box. The boxes hold their solids, so nothing outside can press.
- Coupling: Reviewed. A corner takes the greatest depth among the solids of a row, and corners are independent. Nothing is solved together.
- Numerical decisions: Reviewed. [clearAlong](../../src/internal/surface-marks/clearAlong.ts) asks for the first crossing of a line that starts at the greatest depth. If that crossing leads out, the line has begun inside and the depth is the greatest one. Where two triangles are met at once the lower number counts.
- Approximation: Reviewed. The depth at a corner follows from the solid itself. Only the outline between corners is approximated. An edge is at most a sixth of the least width of a solid, which leaves a round outline by less than a hundredth of that width, as [EDGES_ACROSS](../../src/internal/surface-marks/EDGES_ACROSS.ts) derives. A width below a thirtieth of the greatest one gets edges of half of it by [thinEdge](../../src/internal/surface-marks/thinEdge.ts), down to a quarter percent of the greatest width. So no sheet or rod of at least half a percent falls between two corners. A thinner one can, as the documentation states. A surface that needs more than 200000 triangles is divided no further and comes with an error that says so. What a solid passes between two rows is not read, as the documentation states, and `preparePassingParts` tells how close the rows have to be.

A line needs only its first crossing. It took every crossing with the whole solid before, with a normal for each, and sorted them. [prepareTriangleLine](../../src/internal/surface-line/prepareTriangleLine.ts) now searches the nearest one, which passes over every box beyond the best crossing found and makes one normal. A line through `m` layers of a mesh therefore no longer reads all `m`. [prepareConvexLine](../../src/internal/surface-line/prepareConvexLine.ts) reads the far side only when the near one lies behind the start.

For `P` joined boxes and `T` triangles the hierarchy replaces `P * T` tests of boxes. For `H` depths in `R` rows the result holds at most `H` entries and `3R` seconds instead of one number for each corner and second.

`src/internal/surface-marks/joinSpans.test.ts#groups spans by cell instead of pairwise scanning all kept boxes while still merging close spans` and `src/internal/surface-marks/prepareCorners.test.ts#a box finds the corners in it and within its reach, and asks few others` count work. `src/internal/surface-marks/prepareSurfaceMarks.test.ts#a sheet and a rod that rest leave a dent along their whole length however thin they are` looks for a dented corner at each centimetre of a slanted blade and wire of 5 mm. `src/internal/surface-marks/prepareSurfaceMarks.test.ts#a sheet that lies in the surface is divided for its other widths alone` compares the triangles below a thin and a thick plate. `src/internal/surface-marks/prepareSurfaceMarks.test.ts#many balls leave the dents that a search through all of them gives, each on edges of its own size` compares the dents of many boxes with an exhaustive search.

`src/internal/surface-line/meetSurfaceLine.test.ts#it is the first of all crossings from outside, from inside and on the surface` compares the first crossing with the full list for each kind of solid. `src/internal/surface-line/meetSurfaceLine.test.ts#a line through many layers works out the normal of its first triangle alone` and `src/internal/mesh-ray-query/meshRayPruning.test.ts#a nearest query through 100 stacked layers visits one leaf in either direction` count what a line reads.

`src/internal/surface-marks/prepareSurfaceMarks.test.ts#a surface of up to 200000 triangles is divided, and one of more keeps its triangles and is told` stands on both sides of the limit of triangles.

All of these but the case of 100 layers passed. That one has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One request prepares each solid once for all its lines, and one hierarchy of boxes, one division and one grid of corners for all solids and rows. While a solid keeps its place number for number, [listNearSolids](../../src/internal/surface-marks/listNearSolids.ts) keeps its box, and the dents of that box serve every row of the rest. Any other place is read again, also when the solid returns to an earlier one.

Any changed input needs a new preparation, because each of them can change the division or a depth. Nothing is kept between requests, so an undo equals a fresh result. An appearance or a mass is not read. The hierarchies live only during the preparation and are never refitted.

`src/internal/surface-marks/prepareSurfaceMarks.test.ts#unpressed triangles retain topology without reading geometry or normals` counts no read of a coordinate. `src/space/AutoMovieGeometrySurfaceMarks.test.ts#reuses prepared marks with zero source rereads, clamps to [0, greatest], and preserves edit/undo parity` compares edits and undo. `src/internal/surface-marks/prepareSurfaceMarks.test.ts#a solid that rests is asked in its first row alone` counts the lines of a solid that stands still over four and eight rows. Both cases of `prepareSurfaceMarks.test.ts` passed, the other has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySurfaceMarks.ts#AutoMovieGeometrySurfaceMarks.preparePassingParts

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` reads a solid only in the rows that it gets, so a solid that jumps between two rows leaves separate dents. A caller that samples a motion gives [preparePassingParts](../../src/space/AutoMovieGeometrySurfaceMarks.ts) the solid, its places at two seconds and the box of the surface, and learns how many rows the movement between them needs. The operation solves no motion. It takes the way between the two places as even, as the documentation states.

[prepareSurfaceHistory](../../../render/src/internal/surface-marks/prepareSurfaceHistory.ts) in Render is the caller. It chooses the rows of dents and of layers by this number, and also those of matter that is laid, which it states as a ball of the stated radius. The rule reads the kind and the size of a solid, never a name.

Render chose the rows by a rule of its own before. That rule counted the way of the origin of every link of every body, whether it marks the surface or not, and left out turns. The far end of a turning blade could jump by more than its width, while a distant runner made more rows.

`src/internal/surface-marks/preparePassingParts.test.ts#no point of a turning solid passes an edge within a part, and few parts are too many` gives it a ball, a capsule, a cylinder, a box, a hull and a mesh. [prepareSurfaceHistory.test.ts](../../../render/src/internal/surface-marks/prepareSurfaceHistory.test.ts) reads the rows that Render makes of the answers. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only the box of the solid is prepared, without faces, areas or a volume. A movement that stays clear of the surface ends after its two middles.
- Shape construction: Not applicable. No shape is built. [spanSolid](../../src/internal/surface-marks/spanSolid.ts) gives the same box that `prepare` uses.
- Spatial queries: Reviewed and applied. The box around both middles grows by the half diagonal of the solid and by half of the way, because an arc of up to half a turn leaves its chord by at most half of that chord. The comparison is not rounded outward. A miss by a rounding only leaves out rows of a solid that touches the box from outside.
- Coupling: Reviewed. Two places give the number directly, and solids do not depend on one another. The ways along the three axes of a solid add up as one length, so a slanted way cannot pass an edge in each of them at once.
- Numerical decisions: Reviewed. No sign is certified. Lengths are taken by `hypotBinary64`, and a number of parts beyond the range is `Infinity`, which a caller limits.
- Approximation: Reviewed. A part counts along each axis as a share of the edge of [edgeAcross](../../src/internal/surface-marks/edgeAcross.ts), a sixth of the width there, which also sizes the triangles. The three shares make up a length of at most 1. The number is an upper bound, so it can ask for more parts than a movement needs, and never for fewer.

For a ball of the radius `r` that moves by `s` between two rows, the ridge between them is `r - sqrt(r^2 - s^2 / 4)` too high. At a sixth of its width that is `0.014 r`. The former rule let `s` be `r`, which leaves `0.134 r`, so a track that is less deep than that fell apart into dents.

The bound is derived in [preparePassingParts](../../src/internal/surface-marks/preparePassingParts.ts). The solid turns evenly by the angle `a` about one axis `u` while its middle goes straight on by `w`.

- The way of a point `p` about the middle is `a` times `u x p` in the axes of the solid at every second. For a box its greatest part along an axis is that of a corner.
- An axis `e` of the solid stays within `sin(u, e) * (1 - cos(a / 2))` of the chord between its first and last place. So the way of the middle along it is at most the greater one of both ends and that share of `w`. Reading only the ends would miss a blade whose thin side points along the way in the middle of its turn.

For a capsule only the ends of its axis count, and for a cylinder the rims about them. A spin about that axis moves neither, so a rolling wheel gets no rows for its spin.

A width below a tenth of the greatest one counts as that tenth, as in the division of the surface. Below a thirtieth such an edge would exceed half of the width, and a blade that moves across its thin side would leave gaps. [thinEdge](../../src/internal/surface-marks/thinEdge.ts) therefore limits a part to half of the width, so the blade still covers half of its last place. The least width that counts is half a percent of the greatest one, the part of an extent by which a place may miss. Two places of a thinner blade lie at most a quarter percent apart, as the documentation states.

Preparation reads each point of the solid once, and each movement then takes a fixed number of products. The former rule read every link of every body for each picture.

`src/internal/surface-marks/preparePassingParts.test.ts#no point of a turning solid passes an edge within a part, and few parts are too many` compares the number with a scan of 1024 steps for each kind of solid, from below and from above. `src/internal/surface-marks/preparePassingParts.test.ts#a movement without a turn is divided by its way along the axes of the solid` asks for the equal number. `src/internal/surface-marks/preparePassingParts.test.ts#the ridge between two readings of a ball stays below a seventieth of its radius` is the closed form above. `src/internal/surface-marks/preparePassingParts.test.ts#a round solid that spins about its own axis is read once, and a tumbling one oftener` and `src/internal/surface-marks/preparePassingParts.test.ts#a movement counts only where it can reach the surface` cover the spin and the box. The rows of a body that never comes near are counted in [prepareSurfaceHistory.test.ts](../../../render/src/internal/surface-marks/prepareSurfaceHistory.test.ts). `src/internal/surface-marks/preparePassingParts.test.ts#a thin solid still covers its last place after each part, down to half a percent of its width` compares the way of a part with the thickness on both sides of each limit. `src/internal/surface-marks/prepareSurfaceMarks.test.ts#the dents of a sheet that moves across its thin side join in a track` asks for the full depth at every corner of the track. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation reads the solid and serves every pair of places and every box. It keeps the box, the edges and the middle of the solid and reads nothing of the solid afterwards, except the kind and the sizes of a round one. No state changes with a request, and nothing is kept between preparations.

A changed size or placement of the solid needs a new preparation. Another place, another surface, a material or an appearance does not. Render prepares each solid once for each motion that it reads, and again for dents that stay beside dents that do not, because these read different spans of motion.

[prepare](../../src/space/AutoMovieGeometrySurfaceMarks.ts) finds the box of a solid again, because it gets rows from any caller. That is one pass over the points of the solid for each surface.

`src/internal/surface-marks/preparePassingParts.test.ts#one preparation reads the solid once for all movements, and an undone edit answers as before` counts one read of each point for fifty movements and compares edits and undo. It has not been run on this revision, and independent review is outstanding.

- satisfied: true
