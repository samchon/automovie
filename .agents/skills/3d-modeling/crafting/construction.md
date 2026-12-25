# Construction

Declare forms through the modeling SDK and let the compiler calculate them. Report an operation the SDK lacks to its owner.

## Representation

- [Loft](lofting.md) limbs and bodies.
- Use metaballs only for rounded masses that blend into one rigid part.
- Leave out an optional segment count, and the compiler takes the fewest within 1 mm of the curve and 20 degrees from one segment to the next. The count does not depend on a camera, because one model serves every shot. State one when the real form has that many sides, an action addresses one of them, or the view or a contact needs less than a millimeter of error.
- Take placements, weights, UVs and measurements from the definition that generates a part, never from its display mesh.
- Define a boundary that two parts share once, and have both read it.
- Size a feature on a surface in physical units, never in chart parameters.
- Apply stylization as a separate transform over the real form.

## Tests

A band is the range a seed draws a dimension from. It never limits a stated value. Test the center and both ends of each band, one dimension at a time.
