# src/motion/AutoMovieEngineMotionConveyor.ts#AutoMovieEngineMotionConveyor.prepare

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states what a station is and how the band's travel moves it, why every link reads the same travel (spacing kept, no drift, as conveyor and escalator practice runs the step band and handrail at one speed), how the closed path is measured and searched, the two link orientations and how a sprocket is rounded, and both refusals.

## @evidence contracts/development/implementation.md#principled-implementation

A link's station is `(station + travel(t)) mod length`, a pure function of film seconds, so links never drift apart and a frame can be read at any second in any order. The path is a closed polyline measured by arc length; the wrapped station is found on its cumulative lengths, and a zero-length segment is never chosen because the search prefers the segment that starts at the same station. A `level` link keeps the conveyor frame's axes; a `tangent` link takes the basis `X = axis`, `Z = the segment's direction`, `Y = Z × X`, converted by the engine's shared basis-to-quaternion owner, constant along each segment. Paths with fewer than two vertices or no length are refused with a reason rather than read.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation measures the path once and builds each segment's rotation once. A frame read is one modulo, one binary search over the vertices and one linear interpolation, and it copies the prepared rotation rather than recomputing it.
