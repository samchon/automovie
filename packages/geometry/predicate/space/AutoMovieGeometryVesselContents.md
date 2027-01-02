# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `src/internal/vessel-contents/fillVessel.ts#fillVessel`, measuring a closed room's cubic-metre volume and exposing level-surface, cut, hold-share and tilt queries. It applies to every admitted closed room mesh and explicitly computes volume because vessel contents request it; no body mass or inertia is calculated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the room volume and the four content query closures over the closed room are produced.
- Shape construction: The closed mesh's oriented faces are read and its volume integrated; cut geometry is generated only when a surface cut is demanded.
- Spatial queries: Surface finding solves the plane that leaves the requested share below it; cuts clip the room mesh by that plane using exact polygon clipping.
- Coupling: Volume integration, level surface solving and cut clipping share the room's oriented geometry and volume measure so shares match measured cubic metres.
- Numerical decisions: Volume uses closed-mesh divergence integration in binary64; sharp boundaries and rounding are handled using the documented share and rounding bounds.
- Approximation: Tilt queries are bounded to a third of a degree and horizontal-surface/cut meshes approximate the level set discretely; rounding tolerance is stated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closed room mesh is analyzed once at preparation and the returned closures reuse its indexed/oriented structure across arbitrary surfaces and tilts; no hidden global cache exists.

- satisfied: true

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.surface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPrepared.surface` declares finding the contents' level surface for a filling state (up direction, share and optional repose), implemented by `src/internal/vessel-contents/fillVessel.ts#fillVessel`. It handles every admitted share and up direction and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the plane normal and offset leaving the requested volume share are produced.
- Shape construction: No mesh is built; the function solves the plane height on the prepared room volume.
- Spatial queries: The solver evaluates volume below candidate planes using the prepared room's oriented mesh integration.
- Coupling: Share, up direction and room volume are coupled to one plane solution; repose adjusts the admissible surface orientation law.
- Numerical decisions: The plane height solve uses binary64 root finding to the stated volume tolerance; early returns cover share 0 and 1 exactly.
- Approximation: The returned plane represents the contents' mathematical level surface; granular/repose effects are limited to the documented model.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared room's orientation and volume data are reused per call without rebuilding the mesh; no cache is added by the member.

- satisfied: true

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPrepared.cut` declares cutting out the part of the contents below a surface, implemented by `src/internal/vessel-contents/fillVessel.ts#fillVessel`. It handles every admitted surface across the closed room and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the cut surface mesh data (walls and cap) below the plane is produced.
- Shape construction: The closed room mesh is clipped by the plane and the exposed cut is closed with a cap, preserving face orientation.
- Spatial queries: The plane defines the cut directly; no spatial index search is performed.
- Coupling: Cut walls and opening polygon are coupled from the same clipped faces so the resulting surface is closed.
- Numerical decisions: Clipping intersections and orientations use binary64 geometry with exact orientation predicates where needed.
- Approximation: The cut is exact for the planar triangle mesh; curved room surfaces inherit their mesh discretization.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The cut reuses the prepared room mesh data without rebuilding other parts; each call returns an independent cut structure with no hidden cache.

- satisfied: true

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.holds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPrepared.holds` declares reading the share of contents that stays below the lip for a given up direction and lip point, implemented by `src/internal/vessel-contents/fillVessel.ts#fillVessel`. It covers every admitted up/lip pair and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the retained volume share below the lip-oriented surface is returned.
- Shape construction: No new mesh is built; the room's oriented volume below the lip plane is evaluated.
- Spatial queries: The lip height and up direction define a plane; its orientation relative to the lip determines the retained volume.
- Coupling: Up direction, lip direction and volume integration are coupled so the returned share matches the cut geometry convention.
- Numerical decisions: Volume evaluation uses the prepared closed-mesh integration in binary64.
- Approximation: The share derives from planar level cuts of the triangulated room, so curved surfaces inherit mesh discretization.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared room structure is reused across hold-share evaluations; no per-call mesh rebuild or hidden cache occurs.

- satisfied: true

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.tilts

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPrepared.tilts` declares preparing the tilt-angle reader at which a requested share first spills for a given rotation axis and lip, implemented by `src/internal/vessel-contents/fillVessel.ts#fillVessel`. It handles every admitted axis, lip and share and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the first spill tilt in degrees for a requested share is produced.
- Shape construction: No new mesh; the room is rotated about the given unit axis and the room volume below the lip plane is evaluated while marching tilt.
- Spatial queries: Tilt search evaluates hold share over rotations without rebuilding room geometry; monotonic share allows bracketing and refinement.
- Coupling: Share threshold, lip geometry, axis rotation and prepared volume integration are coupled in one bounded search.
- Numerical decisions: Rotation uses binary64 angle recomputation, and the result is reported within a third of a degree with the documented conservation tolerance.
- Approximation: Tilt angles are approximate to the documented third-degree band, and shallow losses below the stated share/rounding bound are not reported.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared room's oriented geometry is reused throughout the tilt search and across returned share readers; no hidden cache exists.

- satisfied: true

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.stream

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`stream` delegates to `src/internal/vessel-contents/throwStream.ts#throwStream`, producing points and radii of a stream thrown with given origin, velocity, gravity, flow, fall and optional chord error. It serves every admitted stream input and computes only the parabolic trajectory and continuity-based radius; no volume or inertia integration exists.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only ordered stream places and radii are produced.
- Shape construction: The trajectory is a closed-form parabola sampled at chord-error-driven steps; no mesh is constructed.
- Spatial queries: No spatial query is performed; points follow the supplied ballistic path.
- Coupling: Velocity, gravity and fall determine both elapsed time and radius via steady continuity `flow / (pi * maxRadius^2)`, keeping speed and radius consistent.
- Numerical decisions: Step count uses the caller's chord error or the documented `falls/1024` default and rejects more than 4,194,304 chords; positions use binary64 and throw on overflow.
- Approximation: Chords approximate the parabola within the stated chord error; stream radius follows the steady continuity law without simulating spray breakup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is a direct closed-form per call with no retained cache or hidden state.

- satisfied: true
