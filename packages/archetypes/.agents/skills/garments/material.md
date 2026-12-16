# Material

## Rest shape

Keep flat coordinates in metres along warp and weft for each panel corner. Derive rest lengths, angles and areas there. Wrapping or stretching the panel onto a support changes placed lengths only.

Map each pattern corner to a physical particle. Share a particle across a welded stitch and keep coincident unjoined layers separate. Map each display vertex back to its particle or its triangle and interpolation weights. Split display vertices for texture or normal discontinuities. Sum mass from retained flat area and areal density once per layer, including folded fabric.

Check that the chosen solver can represent the draft. Indexed cloth derives edge lengths from world rest points and stores at most one UV pair per particle. A stretched placement used as rest erases the preload. Keep separate panel coordinates at welds and report any rest lengths or material laws the solver cannot carry.

## Response

For each triangle form the flat and placed matrices from the same two directed edges as columns. Reject a singular flat matrix. Multiply the placed matrix by the inverse flat matrix. The lengths of the transformed unit warp, weft and diagonal bias directions give stretch ratios. Measure shear by the change in angle between warp and weft. Measure bending by the change in fold angle across adjacent faces.

Calibrate tension from directional strip tests, shear from in-plane distortion and bending from out-of-plane deflection. Check the fitted laws against independent loads and bias samples. Keep measured thickness separate from extra collision clearance.

Repeat the same loading with finer triangles, changed edge directions and smaller time steps. Compare extension, sag and reactions against measurement uncertainty and the required accuracy. Judge settling over a physical time interval by residual forces, speed and constraint errors. An iteration count alone gives no error bound.
