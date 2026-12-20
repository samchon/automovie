# Material

These checks apply to the compiler's cloth services. Trace each material law and coefficient to its source and test. Leave unsupported responses unavailable and report the missing evidence.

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

Measure engineering strain along warp, weft and both diagonal biases. Measure shear from the change in angle between warp and weft. Measure bending from the change in curvature in material coordinates. Rotate the mesh relative to a fixed physical bend and refine it to check energy convergence. Check the interior and free edges separately.

Check the full face, including when every edge passes. For orthonormal yarn directions $p,q$, set $u=Fp$, $v=Fq$ and $C=F^\mathsf{T}F$. Measure the area ratio $J$, signed angular shear $\gamma$ and principal stretches $\sigma_1\geq\sigma_2$ by

```math
J=\lVert u\times v\rVert,\qquad
\gamma=\operatorname{atan2}(u\cdot v,J),\qquad
\sigma_1=\sqrt{\lambda_{\max}(C)},\qquad
\sigma_2=J/\sigma_1.
```

Reject a collapsed face before division. Computing $J$ from the cross product avoids subtracting nearly equal squared lengths on highly sheared cloth. Record the worst face for each limit and its distance from the nearest pin or seam.

## Calibrate the response

Calibrate tension from directional strip tests, shear from in-plane distortion and bending from out-of-plane deflection. Check the fitted laws against independent loads and bias samples. Keep measured thickness separate from extra collision clearance.

Keep a measured limit on material extension separate from a delivery threshold. A constraint that stops stretching carries load. Include its reaction in force balance. Check the delivered strain independently.

## Check convergence

Repeat the load with finer triangles, changed edge directions and smaller solver steps. Compare extension, sag and reactions against measurement uncertainty and required accuracy.

Flip both diagonals on a common grid and mirror the cut with its support. Compare symmetric and perturbed collision-free starts within one shared solve budget, including successful fits. Report distinct stable folds and any change in admission. Among admitted folds, keep the one from the start that represents the dressing. Lower energy alone does not identify it.

Judge settling over a physical interval by residual forces, speed and constraint errors. Iteration count alone gives no error bound.
