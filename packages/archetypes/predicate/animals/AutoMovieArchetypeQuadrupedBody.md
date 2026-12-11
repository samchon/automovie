# src/animals/AutoMovieArchetypeQuadrupedBody.ts#AutoMovieArchetypeQuadrupedBody.rig

## @evidence contracts/development/common.md#meaningful-documentation

The withers height, girth and species proportions give model-space landmarks in metres. The girth controls the torso cross section. When that section's normal cap would put the hindquarters center ahead of the trunk join, the short croup sets the cap independently. The measured buttock is the rear pole and the authored tail-base height intersects that cap where the height can be represented.

## @evidence contracts/development/implementation.md#principled-implementation

The short croup's collar and cap each take half the axis from the rear trunk join to the buttock. The neutral leg root uses the same sagittal ellipse as the hull and the skin. Eberly's projection determines the nearest point on a short cap without moving the modeled foot or changing the bar lengths. [Distance from a Point to an Ellipse](https://www.geometrictools.com/Documentation/DistancePointEllipseEllipsoid.pdf).

## @evidence contracts/development/implementation.md#efficient-algorithms

The rig records the cap once, and the convex part, skin, mass split and posed obstacle consume it. The customary circular slice still uses its direct projection. The monotone ellipse solve runs only outside a short cap.

# src/animals/AutoMovieArchetypeQuadrupedBody.ts#AutoMovieArchetypeQuadrupedBody.barrel

## @evidence contracts/development/common.md#meaningful-documentation

The result contains the axis span, cross section and any separate cap depth for each barrel, all in metres. A missing cap depth uses the cross-section half-depth.

## @evidence contracts/development/implementation.md#principled-implementation

Both parts derive from the same construction solids that locate the limb attachments, so the short croup's cap reaches the same landmark on the rendered skin and physical hull.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each span is the distance between its two known axis centers. No rendering or mesh traversal is needed to read the shape.
