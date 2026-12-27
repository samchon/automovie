# Construction

Declare forms in the modeling SDK for the compiler to calculate. Report missing operations to the SDK owner.

## Representation

- [Loft](lofting.md) limbs and bodies.
- Use metaballs only for rounded masses that blend into one rigid part.
- Omit optional segment counts by default. The compiler uses the fewest segments within 1 mm of the curve and 20 degrees between adjacent segments, regardless of camera. One model serves every shot. Specify a count to match real sides, target a side in an action or keep error below a millimeter for a view or contact.
- Take placements, weights, UVs and measurements from the definition that generates a part, never from its display mesh.
- Define shared boundaries once for both parts to read.
- Size surface features in physical units, never chart parameters.
- Apply stylization as a separate transform over the real form.

## Tests

A band bounds a seeded dimension, never an explicit value. Test its center and both ends one dimension at a time.
