# Check mesh construction

Reuse a rejected join's indices in a later join. Check that no vertex, seam or extremum from the rejected join survives.

Check that an odd number of axis reflections reverses triangle winding and an even number preserves it. In both cases, verify that each face retains its original provenance.

## Transfer to another surface

Test unchanged connectivity, a new crossing and a lost crossing.

Measure the surface residual at the returned vertices. Check vertex normals and face winding independently against the target surface.
