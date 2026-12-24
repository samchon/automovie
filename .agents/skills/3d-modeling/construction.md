# Construction

Declare forms through the modeling SDK and let the compiler calculate them. Report an operation the SDK lacks to its owner.

## Representation

- [Loft](lofting.md) limbs and bodies.
- Use metaballs only for rounded masses that blend into one rigid part.
- Leave out an optional segment count, and the compiler chooses it. State one when the real form has that many sides, an action addresses one of them, or the view or a contact needs less than a millimetre of error.
- Apply stylization as a separate transform over the real form.

## Parts

- Take placements, weights, UVs and measurements from the definition that generates a part, never from its display mesh.
- Define a boundary that two parts share once, and have both read it.
- Declare a gear or chain as an `IAutoMovieModelCoupling` between its joints.
- Size a feature on a surface in physical units, never in chart parameters.

## Level of detail

- Drop relief only when it spans less than two pixels in the closest view. Carry the dropped relief in a normal map or the roughness.
- Never drop a moving part, pivot, support, contact surface or clearance.

## Materials

- Keep shade and highlights out of the base color.
- Make grain, weave and brushing with a `procedural` surface and `AutoMovieGeometryProceduralPattern`.

## Tests

A band is the range a seed draws a dimension from. It never limits a stated value. Test the centre and both ends of each band, one dimension at a time.
