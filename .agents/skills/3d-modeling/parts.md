# Parts and surfaces

## Parts

- Give each part that moves its own node at its real pivot.
- Declare a gear or chain that the view or an action shows as an `IAutoMovieModelCoupling` between its joints.

## Level of detail

- Drop relief only when it spans less than two pixels in the closest view. Carry the dropped relief in a normal map or the roughness.
- Never drop a moving part, pivot, support, contact surface or clearance.

## Materials

- Keep shade and highlights out of the base color.
- Repeat a texture at its real size. Its `coordinateSource` decides the scale.
- Use the OpenGL version of a normal map. The DirectX version turns bumps into dents.
- Where a form has no texture, make grain, weave and brushing with a `procedural` surface and `AutoMovieGeometryProceduralPattern`.
