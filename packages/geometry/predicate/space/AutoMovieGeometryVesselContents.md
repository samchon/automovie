# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.surface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [surface](../../src/space/AutoMovieGeometryVesselContents.ts) the direction that is up, the share that is full and an angle of repose. It gets the plane below which that share of the room lies. A liquid takes the angle 0 and grain another one, and both use one path in [fillVessel](../../src/internal/vessel-contents/fillVessel.ts).

[prepareFill](../../../render/src/internal/vessel-drawing/prepareFill.ts) in Render draws the contents from it, and [modelFills](../../src/internal/model-runtime/modelFills.ts) reads the same planes for their mass. No flow is solved, as the documentation states.

`src/space/AutoMovieGeometryVesselContents.test.ts#its surface stays level and the amount stays the same while the vessel tilts` and `src/space/AutoMovieGeometryVesselContents.test.ts#a heap keeps its surface in the vessel up to its angle` read both kinds. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An empty or a full room needs only its lowest or highest corner. The sweep is built for the first share between them. No triangle of the contents is cut.
- Shape construction: Reviewed and applied. [sweepVessel](../../src/internal/vessel-contents/sweepVessel.ts) passes a level plane once through all corners and writes the volume below it as one cubic for each slab. No surface is built.
- Spatial queries: Reviewed and applied. The volume never falls with the height, so one binary search finds the slab.
- Coupling: Reviewed and applied. One cubic holds the height. Its closed root is the seed of at most four Newton steps, and halving follows.
- Numerical decisions: Reviewed and applied. The volume at the height is summed once over all triangles. When it misses by more than `2^-30` of the room, [settleVesselHeight](../../src/internal/vessel-contents/settleVesselHeight.ts) applies the correction: the slope of the sweep corrects the height inside its bracket, and halving takes over after four steps. The search ends at that error or where no number lies between its ends.
- Approximation: Reviewed. The room is the closed mesh that is given. Corners whose heights differ by less than `2^-17` of the whole height share one level in the sweep. The sum over the triangles uses the heights themselves, so this moves only the seed.

The sweep gave wrong volumes for a floor that is level but for rounding. A triangle whose corners lie a gap `g` apart in height has a coefficient of up to `1 / (3 * g^2)` of its area times the height. It is taken back once the plane has passed. With `g` near `1e-17` that number is near `1e33`, and all other coefficients of the running sums were lost beside it. A cup that widens and stands upright but for rounding is such a case. The shared levels bound the coefficient by `2^34 / 3`, and the sum over the triangles confirms or corrects what remains.

For `F` triangles and `V` corners, `q` shares of one orientation take one sort of `V` heights, one pass over `F` triangles for the sweep and mostly one more for each share. Halving over the whole room to the same error would take about 30 passes for each share.

`src/space/AutoMovieGeometryVesselContents.test.ts#early-returns exact bounds for share 0 and 1 and solves exact cubic volume for a pyramid` compares with cube roots, and `src/internal/vessel-contents/fillVessel.test.ts#indexed boxes retain volume, fill and cuts when projected areas leave binary64` goes to widths of `2^-600` and `2^600` m. `src/internal/vessel-contents/solveVesselSlab.test.ts#reads the slab cubic prepared by sweepVessel instead of rescanning every triangle` checks the cubics of two frusta.

`src/internal/vessel-contents/fillVessel.test.ts#a widening cup that a rotation turned upright fills to its closed volume, also over a floor of many triangles` has a floor that leans by rounding alone, and `src/internal/vessel-contents/fillVessel.test.ts#a floor whose corners the sweep takes for one level still fills to its closed volume` one that leans within a shared level. `src/internal/vessel-contents/settleVesselHeight.test.ts#one pass over the wet triangles confirms a height, a near miss takes two or three, and any seed ends in the volume` counts the passes. These three passed, the others have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A room keeps the reader of its last orientation. Every further share of it uses the same heights and the same sweep. A direction or a repose that differs in any bit makes a new reader in the same storage. Only the last one is kept, because a vessel that moves seldom returns to an orientation. `surfaces` in [fillVessel](../../src/internal/vessel-contents/fillVessel.ts) gives callers with many shares a reader of their own.

The normal is frozen and shared by all shares of an orientation. A changed room needs a new preparation. An appearance or a density is not read. No mesh hierarchy exists.

`src/internal/vessel-contents/fillVessel.test.ts#hoists surface projection/sweep across repeated identical up/repose calls and invalidates on signed-zero or orientation change` counts normals and changes the caller's vector in place. `src/space/AutoMovieGeometryVesselContents.test.ts#reuses prepared vessel, cached surface orientation sweep and 5-degree tilt table across probes with edit/undo parity` counts sweeps and compares edits and undo. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [cut](../../src/space/AutoMovieGeometryVesselContents.ts) a plane and gets the walls of the room below it and the lid that closes them. [cutBelow](../../src/internal/vessel-contents/cutBelow.ts) takes any plane, also one that no share gave.

[prepareFill](../../../render/src/internal/vessel-drawing/prepareFill.ts) in Render draws both parts, and [fillKnots](../../src/internal/model-runtime/fillKnots.ts) measures their mass. The normals and materials of the picture stay in Render.

`src/space/AutoMovieGeometryVesselContents.test.ts#its surface stays level and the amount stays the same while the vessel tilts` cuts a box in six attitudes. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only the triangles of the contents are made. No volume, height or tilt is calculated.
- Shape construction: Reviewed and applied. A triangle above the plane is left out, one below it is copied, and one that crosses gives at most two. The lid closes the directed edges that the crossings leave.
- Spatial queries: Reviewed and rejected. The offset of each corner from the plane decides its triangles. A hierarchy could pass over dry parts, but every wet triangle must be written anyway.
- Coupling: Reviewed. The lid takes its corners from the walls, so the two share their rim number for number.
- Numerical decisions: Reviewed and applied. Both triangles at an edge interpolate from the end outside, so they get the same point. A corner on the plane counts as outside, and the crossing there is the corner itself. [orient2d](../../src/internal/binary64/orient2d.ts) gives exact signs for the lid.
- Approximation: Reviewed. The cut of flat triangles is again flat, so only the points are rounded.

[cutVesselLid](../../src/internal/vessel-contents/cutVesselLid.ts) makes a fan from the middle of the rim when that middle lies inside of every edge, by one triangle for each edge. Otherwise [triangulatePlanarGraph](../../src/internal/planar-triangulation/triangulatePlanarGraph.ts) fills the borders by parity, which covers holes and separate parts.

With `V` corners and `F` triangles a cut takes `V` offsets instead of `3F` and reads no coordinate of a dry triangle.

`src/space/AutoMovieGeometryVesselContents.test.ts#its surface stays level and the amount stays the same while the vessel tilts` sums the volume of walls and lid and checks that the lid lies in the plane. `src/internal/vessel-contents/fillVessel.test.ts#cutBelow skips triangles wholly above the cut plane with single coordinate reads per vertex` counts reads. `src/internal/vessel-contents/fillVessel.test.ts#a cut closes a room around a pillar and two separate rooms with lids of their own area` compares a lid with a hole and one of two parts with their areas. It passed, the others have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The room packs its corners once for all planes. A cut overwrites one list of offsets and returns arrays of its own, so two results never share storage. A plane is not kept, because an equal one is asked again only by a caller that already holds its result. [prepareFill](../../../render/src/internal/vessel-drawing/prepareFill.ts) does not ask for an unchanged share and direction.

A changed room needs a new preparation. An appearance or a density is not read. No mesh hierarchy exists.

`src/internal/vessel-contents/fillVessel.test.ts#preparation reads each shared corner once across cuts and orientations` counts reads of the source. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.holds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller asks [holds](../../src/space/AutoMovieGeometryVesselContents.ts) which share of the room stays below its lip while a direction is up. The lip is any point, so a spout and a rim are one case. `tilts` reads the same function in [fillVessel](../../src/internal/vessel-contents/fillVessel.ts). When the contents leave, and how fast, is not decided here.

It is a static measurement of a closed room, which belongs to Geometry. Any closed room serves, and one of several parts too. The request needs one sum over the faces and builds no surface of the contents.

`src/space/AutoMovieGeometryVesselContents.test.ts#a tilt gives away what no longer stands below the lip` and `src/internal/vessel-contents/fillVessel.test.ts#holds and tilts match independent measureBelow reference across intersecting, full, empty and zero-volume vessels` read two rooms. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only the volume below one known plane is summed. No height is searched, no sweep is made and nothing is cut.
- Shape construction: Reviewed and applied. Each triangle adds the prism between itself and the plane, from its prepared area and [the mean depth of its corners](../../src/internal/vessel-contents/meanTriangleDepth.ts). No cut face is built.
- Spatial queries: Reviewed and applied. The depths of all corners come first. When all lie on one side the answer is 0 or 1 without a triangle, and a triangle that is dry is passed over.
- Coupling: Not applicable. The plane goes through the lip, so nothing is unknown.
- Numerical decisions: Reviewed. The mean depth of a crossing triangle is a quotient whose value stays below its greatest depth, also where two corners nearly meet the plane. The share is kept between 0 and 1.
- Approximation: Reviewed. The sum is exact for a closed mesh but for rounding, which is about `F * 2^-53` of the areas times the depths.

For `V` corners and `F` triangles a query takes `V` depths instead of `3F` and at most `F` prisms.

`src/internal/vessel-contents/fillVessel.test.ts#holds and tilts match independent measureBelow reference across intersecting, full, empty and zero-volume vessels` compares eight tilts with a separate sum. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The room prepares its corners and areas once, and each query overwrites one list of depths. The answer depends on the room, the direction and the lip alone, so keeping it would only serve a caller that asks the same twice.

A changed room needs a new preparation. An appearance or a density is not read. No mesh hierarchy exists.

`src/space/AutoMovieGeometryVesselContents.test.ts#reuses prepared vessel, cached surface orientation sweep and 5-degree tilt table across probes with edit/undo parity` counts no further read of the source. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.tilts

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [tilts](../../src/space/AutoMovieGeometryVesselContents.ts) an axis and a lip and gets a reader of the first tilt at which the room holds less than a share. [prepareTilts](../../src/internal/vessel-contents/prepareTilts.ts) takes any axis, lip and share. So a jug, a bucket and a shovel are one case, and no kind of vessel has a rule of its own. The answer is a static measurement of the room. How the contents flow out, and how the vessel is moved to that tilt, are not decided here.

`src/space/AutoMovieGeometryVesselContents.test.ts#a tilt gives away what no longer stands below the lip` compares two tilts of a box with closed forms, and `src/internal/vessel-contents/fillVessel.test.ts#a loss that is made good within five degrees is found, and a share that is only just held is not lost` asks a room of three separate parts. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An empty room needs no sum. The search stops in the first interval with a confirmed loss and reads no later row.
- Shape construction: Reviewed and applied. [holdBelowAll](../../src/internal/vessel-contents/holdBelowAll.ts) sums the cones from the lip over the part of each face below several planes. The cut faces go through the lip, so their cones are empty and no lid is built.
- Spatial queries: Reviewed and applied. Steps of 5 degrees are read in order. A step is passed over only when a lower bound of the share suffices for every tilt in it. Any other step is halved, the earlier half first.
- Coupling: Not applicable. The axis and the tilt give the direction, and all planes go through the lip.
- Numerical decisions: Reviewed and applied. A quarter and a half turn are exact. A loss counts only above the rounding of a sum over the faces, which is taken from their number, areas and distances.
- Approximation: Reviewed and applied. Four halvings of 5° enclose the loss within 0.3125°, inside the public third of a degree. Earlier intervals allow a loss of 1/1024 of the requested share plus the rounding allowance. Applying that fraction to the whole room could hide the complete loss of a small remainder.

In the final interval, `crossing` inside `prepareTilts` uses the two signed depths of each corner to estimate where it changes sides. A single scan chooses the change nearest the estimated loss. The measured share there selects the side for interpolation. Both choices stay within the original interval.

The lower bound is derived in [prepareTilts](../../src/internal/vessel-contents/prepareTilts.ts). The direction that is up moves along an arc between two tilts. The arc lies in the triangle of its two ends and the crossing of their tangents. What lies below the three planes of these is below every plane between them.

About a level axis each point of the room passes the plane once in half a turn. The losses of separate steps therefore add up to at most one room, and at most `1024 / share` steps are halved at each width. About any other axis it is twice as many. A table of 0.3125 degrees would read 576 tilts and prove nothing between them.

`src/internal/vessel-contents/fillVessel.test.ts#each tilt lies within a third of a degree of the first loss even if capacity recovers` compares with four losses in closed form. `src/internal/vessel-contents/fillVessel.test.ts#a loss that is made good within five degrees is found, and a share that is only just held is not lost` has a room of three separate parts. `src/internal/vessel-contents/fillVessel.test.ts#a small rest that runs out wholly is told although the vessel takes as much in again` has a rest of a four thousandth of the room. `src/internal/vessel-contents/fillVessel.test.ts#holds and tilts match independent measureBelow reference across intersecting, full, empty and zero-volume vessels` scans every sixteenth of a degree about a level and an oblique axis. `src/internal/vessel-contents/holdBelowAll.test.ts#the room below several planes equals the room that is cut by one after another` checks the sum below up to three planes.

The original interpolation across the opposite lower edge of a half-full box of width 64 missed the diagonal angle by 0.001659807° against a 0.001° limit. With the corner probe the error was below 0.000000007°. `src/internal/vessel-contents/prepareTilts.test.ts#a changing section needs at most one extra volume reading at the first loss` checks widths 128 and 256. Both took seven readings initially and five on repeat, one extra each. The larger error was below 0.000000054°. `src/internal/vessel-contents/prepareTilts.test.ts#a loss in the last row before a quarter turn takes four halvings, and a second search reads no row again` retained 23 then four readings where the cut kept its shape.

All 13 focused tilt and interval cases passed locally. Independent review and full CI remain outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A reader belongs to one room, axis and lip. It keeps the shares at the rows of 5 degrees and the bounds between them, each read at its first use, for all shares that are asked. Finer steps are read again, because they lie elsewhere for each share.

The axis and the lip are copied. A changed axis, lip or room needs a new reader. An appearance or a density is not read. No mesh hierarchy exists.

`src/internal/vessel-contents/fillVessel.test.ts#work-count guard: tilts reads about/lip once and skips empty vessels, while varying inputs changes results` counts reads of both. `src/space/AutoMovieGeometryVesselContents.test.ts#reuses prepared vessel, cached surface orientation sweep and 5-degree tilt table across probes with edit/undo parity` compares edits and undo. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [prepare](../../src/space/AutoMovieGeometryVesselContents.ts) a closed surface around a room and gets its volume and four queries. [fillVessel](../../src/internal/vessel-contents/fillVessel.ts) serves a drink, gravel and feed alike.

[prepareFill](../../../render/src/internal/vessel-drawing/prepareFill.ts) in Render draws from it, and [modelFills](../../src/internal/model-runtime/modelFills.ts) uses the same room for the mass of a model. The caller has to give a closed surface, as the documentation states. [prepareFillRoom](../../src/internal/model-runtime/prepareFillRoom.ts) checks this for models.

`src/space/AutoMovieGeometryVesselContents.test.ts#a room that is seen from inside is the same room` turns the triangles round. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The volume is a result and is summed at once. Heights, sweeps, depths and tilts wait for the query that needs them.
- Shape construction: Reviewed and applied. The cross product of each triangle is made once and serves the volume and all later queries. A room seen from inside is turned round once.
- Spatial queries: Not applicable. Each corner that a triangle uses gets one place in a list, and nothing is searched in space.
- Coupling: Not applicable. The volume is one sum.
- Numerical decisions: Reviewed and applied. Axes outside of `2^-250` to `2^250` m are divided by powers of two, and the volume gets their exponents back with one rounding. Prisms hang from the highest corner, so a room far from the origin loses no digits to its place.
- Approximation: Not applicable. The room is the mesh that is given. An open surface is not repaired.

For `V` corners in use and `F` triangles the preparation reads `3V` coordinates and `3F` numbers of corners. Reading each triangle by itself would take `9F` coordinates.

`src/internal/vessel-contents/fillVessel.test.ts#preparation reads each shared corner once across cuts and orientations` counts these reads at two sizes and compares the volume with a closed form. `src/internal/vessel-contents/fillVessel.test.ts#indexed boxes retain volume, fill and cuts when projected areas leave binary64` covers extreme widths. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The packed corners, areas and volume serve all four queries, and the source is not read again. All storage belongs to the prepared room, so two rooms never share any.

A changed corner or triangle needs a new preparation, and a changed share, direction, plane or lip does not. An appearance or a density is not read. No mesh hierarchy exists.

`src/space/AutoMovieGeometryVesselContents.test.ts#reuses prepared vessel, cached surface orientation sweep and 5-degree tilt table across probes with edit/undo parity` counts reads after the preparation and compares a restored room with the first one. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.stream

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [stream](../../src/space/AutoMovieGeometryVesselContents.ts) where and how fast something leaves a vessel, its flow and how far it falls. It gets places along the thrown curve with the radius of a round stream there. [throwStream](../../src/internal/vessel-contents/throwStream.ts) takes any direction of launch and of gravity.

[prepareStream](../../../render/src/internal/vessel-drawing/prepareStream.ts) in Render draws the tube. The curve is a closed form that is evaluated, so no motion is simulated and no hit is searched.

`src/space/AutoMovieGeometryVesselContents.test.ts#a stream falls as a thrown body and gets thinner` and `src/internal/vessel-contents/throwStream.test.ts#an upward stream retains its endpoint and apex at and above the chord budget` launch it sideways and upward. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Without a flow, a fall or gravity the answer is empty at once. No vessel is read.
- Shape construction: Reviewed and applied. Even steps of time are the fewest chords for a parabola, because the distance of a chord from the curve depends only on its duration. The tube is left to the caller.
- Spatial queries: Not applicable. Nothing is searched in space.
- Coupling: Reviewed and applied. The time of the fall follows from one quadratic and gives all places. The radius follows from the speed and does not act back.
- Numerical decisions: Reviewed and applied. The branch of the root avoids cancellation. [streamSegments](../../src/internal/vessel-contents/streamSegments.ts) decides the number of chords with integers where rounding could change it.
- Approximation: Reviewed. The chords miss the curve by `|g| * T^2 / (8 * N^2)`. A stated error gets the fewest chords that meet it, up to 4194304, and a `RangeError` beyond that. Without one the error is `falls / 1024`, or what 1024 chords reach. The documentation states all of this.

The radius is exact at each place and is not fitted between them. `N` chords cost `N + 1` places. A fall from rest needs 16 chords for 1/1024 of its height, where a fixed number of 1024 would be 64 times as many.

`src/space/AutoMovieGeometryVesselContents.test.ts#stream derives sample count from chordError, caps stagnation radius via maxRadius, and returns empty on zero gravity or non-positive falls` counts places at two errors, and `src/internal/vessel-contents/throwStream.test.ts#stream keeps a finite fall when downward launch speed dominates acceleration` goes to `1e200` m/s. `src/internal/vessel-contents/throwStream.test.ts#chord selection distinguishes adjacent tolerances and the finite station budget` reaches the greatest number of chords and the refusal beyond it. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call finds the time, the scales and the coefficients once and evaluates every place from them. A prepared reader was rejected, because each changed number changes all places, and an unchanged stream is already in the hands of its caller.

Nothing is kept between calls, so an undo equals a fresh result. An appearance or a density is not read. No index or mesh hierarchy exists.

`src/internal/vessel-contents/throwStream.test.ts#stream samples from rest at the chord limit with constant input reads` counts the same reads for two numbers of chords. It has not been run on this revision, and independent review is outstanding.

- satisfied: true
