# Construction

Declare forms in the modeling SDK for the compiler to calculate. Report missing operations to the SDK owner.

## Representation

- Use the prescribed construction for the subject. Otherwise evaluate the surface directly where parameters determine shape and connectivity. [Loft](lofting.md) spans defined by successive profiles.
- Use metaballs only for rounded masses that blend into one rigid part.
- Approximate curves with the fewest segments that meet all limits. Keep deviation within 1 mm and turns between adjacent segments within 20°. Check the final form against the [spatial error limits](../../optimization/spatial-error.md), including between vertices.
- Use one model for every shot. Specify a segment count to match real sides or target a side in an action. Otherwise omit the count if the default meets all limits, including those for views and contacts.
- Take placements, weights, UVs and measurements from the definition that generates a part, never from its display mesh.
- Define shared boundaries once before meshing. Share physical vertices across a continuous seam and traverse its edges in opposite directions on the two sides.
- Size surface features in physical units, never chart parameters.
- Apply stylization as a separate transform over the real form.

## Tests

Use a range (band) only for a seeded dimension. Never apply it to an explicit value. Test the midpoint and both ends of each band, varying one dimension at a time.
