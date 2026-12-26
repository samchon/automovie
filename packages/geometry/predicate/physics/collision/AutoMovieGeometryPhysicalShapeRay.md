# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.ISurface.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The [surface reader](../../../src/internal/physical-shape/ray/preparePhysicalShapeSurface.ts) uses the caller's point and direction and each declared solid's dimensions and pose. The id labels the answer. Declaration order breaks a tie.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [line intervals](../../../src/internal/physical-shape/ray/preparePhysicalShapeSpan.ts) use [Cyrus and Beck clipping](https://www.sciencedirect.com/science/article/pii/0097849378900213) for plane sets and the [sphere quadratic](https://pbr-book.org/4ed/Shapes/Spheres) for balls and capsule ends. A capsule also includes its cylindrical side. For an inward unit direction the entry parameter is in metres. Negating it gives the outer distance along the opposite ray. The reader takes the largest nonnegative distance in one pass. No interval means a miss, and a positive entry lies wholly behind the requested ray. Both leave the result undefined if no other solid answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public surface tests](../../../src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts) check both directions on all axes of a ball, box and capsule at sizes 1e−200, 0.5 and 1e200 m. Duplicate shapes retain the first id. A ray starting past the extent and pointing away misses. Adding a unit sphere 2⁶⁰ m off the ray in either order preserves the near sphere's point, distance and outward normal.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.cast

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`cast`, `castPhysicalShapeRay`, `normalize`, `addScaled`, `add`, `subtract`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `cast` (src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts:169) is decided solely by the SDF callback, ray parameters, tolerance and binary64 constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`cast`, `castPhysicalShapeRay`, `normalize`, `addScaled`, `add`, `subtract`, `hypotBinary64`) was read in full. Method: Hart (1996) sphere tracing advancing by signed distance up to `reach` (at most `reach / tolerance` steps; stops when `distance <= tolerance` or `next === travelled` in binary64), estimating the outward unit normal by central finite differences with step `max(tolerance, sqrt(EPSILON) * max(|p|))`. Returns `undefined` on miss.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts on analytic sphere SDFs across scales `0.05..50`, checking surface hits, outward normals, immediate inside hits and misses returning `undefined`.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `preparePhysicalShapeCast`, `preparePhysicalShapeSpan`, `preparePhysicalShapeFrame`, `readRaySpan`, `spanSphere`, `spanCapsule`, `spanCylinder`, `spanPlanes`, `readPhysicalShapeHull`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepare` (src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts:67) is decided solely by the collider shape, pose and ray arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [bounded ray](../../../src/internal/physical-shape/ray/readRaySpan.ts) clips the local line intervals described above to the caller's reach in metres. It returns zero distance at an interior start and undefined for a miss. [Sphere intersection](../../../src/internal/physical-shape/ray/spanSphere.ts) measures the half chord from the perpendicular projection. Outside radii 2⁻⁵¹¹ to 2⁵¹¹ m, shifting the exponent by 600 puts even the smallest and largest finite radii in a range whose squares lie between 2⁻¹⁰²² and 2¹⁰²². A perpendicular square greater than twice the radius square has a gap greater than one third of their sum. Otherwise their sum fits.

The filter multiplies the sum of the two squares by 4ε, where ε is the binary64 spacing at one. The four operations on the longest path are a square, two additions and the final subtraction. This filter selects extra arithmetic, with no added distance allowance. Following the [adaptive predicate principle](https://www.cs.cmu.edu/~quake/robust.html), the close case compares the squared length of the cross product of offset and direction against radius squared times direction length squared on an [integer grid](../../../src/internal/binary64/finiteBinary64Grid.ts). A larger cross product means a miss. Equality gives a tangent. Dividing a positive difference by the second quantity gives the squared half chord as a fraction of radius squared.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public ray tests](../../../src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts) cover sphere, box, capsule and hull poses at scales 1e−2 to 100, including inside starts, short reach and misses to the side. At the tangent height, moving the line transversely by either sign of the radius divided by 2³⁰ must miss. The zero offset must still touch. A line slightly inside the tangent must enter before the midpoint.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepareCylinder

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareCylinder`, `prepareCylinderCast`, `spanCylinder`, `spanSphere`, `readRaySpan`, `normalize`, `distance`, `addScaled`, `subtract`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareCylinder` (src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts:151) is decided solely by the cylinder endpoints, radius and ray arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [cylinder interval](../../../src/internal/physical-shape/ray/spanCylinder.ts) intersects the slab between the end planes with a [quadratic disk interval](../../../src/internal/physical-shape/ray/spanSphere.ts) perpendicular to the axis. Each lateral direction component is divided by the lateral length, even for a subnormal length. A parallel line has constant radial distance. Missing either interval or finding them disjoint returns undefined.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public cylinder cases](../../../src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts) check vertical and oblique axes, barrel and flat-cap hits and outward normals. The same 3–4–5 chord, tangent and miss hold for balls and cylinders at four scales. A nearly axial ray from twice the radius misses the cap for either sign of the smallest binary64 lateral component. The same directions from above the centre hit.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepareSurface

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The [surface preparation](../../../src/internal/physical-shape/ray/preparePhysicalShapeSurface.ts) binds a line reader to each declared solid's frame. Only its dimensions and face data decide [whether it encloses volume](../../../src/internal/physical-shape/ray/enclosesVolume.ts).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Preparation binds the local clipping planes or quadratic parameters used by `ISurface.read` above. The inverse rotation transforms the line into each shape's frame. The forward rotation returns its entry normal to the body frame. A shape without volume contributes its id and reason to `without`. An empty input has no hit. An entirely rejected nonempty list raises `RangeError` with the reasons.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts across empty bodies (`undefined`), mixed valid + zero-volume bodies (`without` populated while reading outermost shape in `+X` and `-X`), and all-degenerate bodies throwing `RangeError`.

- satisfied: true
