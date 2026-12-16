# Material

## Rest shape

Keep flat coordinates in metres along warp and weft at each panel corner. Derive rest lengths, angles and areas there. Wrapping the panel onto a support changes placed lengths only.

## Map the sewn mesh

Map each pattern corner to a physical particle. Weld stitched corners that move together. Keep coincident unjoined layers separate.

Map each display vertex to its particle or to a triangle with interpolation weights. Split display vertices at texture and normal discontinuities. Count mass once per layer from retained flat area and areal density, including folded fabric.

Check that the solver preserves the draft. Indexed cloth derives lengths from world rest points and stores at most one UV pair per particle. Using a stretched pose as rest erases preload.

Keep separate panel coordinates at welds. Report any rest lengths or material laws the solver cannot carry.

## Measure strain

Use the same two directed triangle edges as columns of a flat matrix $D_m$ in material coordinates and a placed matrix $D_s$ in space. Reject a singular $D_m$. For a unit material direction $d$, compute

```math
F=D_sD_m^{-1},\qquad
\lambda(d)=\sqrt{d^\mathsf{T}F^\mathsf{T}Fd},\qquad
\varepsilon(d)=\lambda(d)-1.
```

Measure engineering strain along warp, weft and both diagonal biases. Measure shear from the change in angle between warp and weft. Measure bending from the change in fold angle between adjacent faces.

## Calibrate the response

Calibrate tension from directional strip tests, shear from in-plane distortion and bending from out-of-plane deflection. Check the fitted laws against independent loads and bias samples. Keep measured thickness separate from extra collision clearance.

## Check convergence

Repeat the load with finer triangles, changed edge directions and smaller time steps. Compare extension, sag and reactions against measurement uncertainty and required accuracy.

Judge settling over a physical interval by residual forces, speed and constraint errors. Iteration count alone gives no error bound.
