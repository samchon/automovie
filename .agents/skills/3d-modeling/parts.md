# Parts and surfaces

## Parts

- Give each moving part its own node at its real pivot.
- For each gear or chain shown in a view or action, declare an `IAutoMovieModelCoupling` between its joints.

## Level of detail

<!-- @reference Coarse forms, Image scale. Visual debugging, Comparison. -->

- Remove geometric relief only when it projects to less than two pixels in the closest view. Preserve the detail in a normal map or roughness.
- Compare [matched views](../visual-debugging/comparison.md#matched-cells) at rest and in motion for visible changes in silhouette or shading.
- Never drop a moving part, pivot, support, contact surface or clearance.

## Materials

- Keep shade and highlights out of the base color.
- Repeat a texture at its real size. Its `coordinateSource` decides the scale.
- Use OpenGL normal maps. DirectX maps invert relief.
- For untextured forms, make grain, weave and brushing with a `procedural` surface and `AutoMovieGeometryProceduralPattern`.
