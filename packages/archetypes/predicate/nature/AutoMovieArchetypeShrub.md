# src/nature/AutoMovieArchetypeShrub.ts#AutoMovieArchetypeShrub.create

## @evidence contracts/development/common.md#meaningful-documentation

The model's origin stands on the floor and its height and width are in metres. The seed draws the boxwood's dimensions from its cited bands, or the middle values when the seed is omitted. Each named stem bends independently about its ground hinge. The visible crown follows all three stems, while the rigid sectors retain the model's mass and colliders. The result includes every independent out-of-band override found before geometry is built.

## @evidence contracts/development/implementation.md#principled-implementation

The displayed crown uses the outer samples of the same ellipsoid as the three rigid sectors. The convex hull excludes their internal cut faces. In plan, the crown fits inside an equilateral triangle whose incircle is the crown's circular projection. The vertices' barycentric weights in that triangle sum to one and assign each triangle vertex to its stem. Shared face vertices share the same blend through bends. The invisible sectors remain attached to their own stems for physical use.

## @evidence contracts/development/implementation.md#efficient-algorithms

One draw session admits the dimensions before building the three rigid sectors and one surface hull. The surface hull reuses the outer samples without deriving physical mass a second time. The builder writes the three part binds and one set of weights per vertex. Posing changes the stems' placements and reads those weights without rebuilding the crown.
