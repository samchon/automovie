# Parts and surfaces

## Parts

- Give each moving part its own node at its real pivot.
- Declare each gear or chain a view or action shows as an `IAutoMovieModelCoupling` between its joints.

## Level of detail

<!-- @reference Coarse forms, Image scale. Visual debugging, Comparison. -->

- Drop relief only below two pixels in the closest view. Preserve it in a normal map or roughness. Check matched views at rest and in motion for visible changes in silhouette or shading.
- Never drop a moving part, pivot, support, contact surface or clearance.

## Materials

- Keep shade and highlights out of the base color.
- Repeat a texture at its real size. Its `coordinateSource` decides the scale.
- Use OpenGL normal maps. DirectX maps invert relief.
- For untextured forms, make grain, weave and brushing with a `procedural` surface and `AutoMovieGeometryProceduralPattern`.
