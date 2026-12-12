# Differential reconstruction of driven skin

## Observations

The registered transfer can vary too quickly even where the source passes the
distance and normal checks. A joint's share changes again when the segment
splits among its helpers and four influences survive. A rotation can then
turn a small change in weights into an edge several times its rest length.
Treating the posed surface as a collection of edge lengths alone leaves the
directions of adjacent triangles unconstrained. The result can wrinkle even
when it satisfies the length checks.

## Local frames and the surface solve

Sorkine and Alexa, [As-Rigid-As-Possible Surface Modeling](https://igl.ethz.ch/projects/ARAP/arap_web.pdf),
sections 2 and 3. Compare libigl at fef4d6da6a192c91eed6b269c3e9c420c495907a,
[`arap_solve`](https://github.com/libigl/libigl/blob/fef4d6da6a192c91eed6b269c3e9c420c495907a/include/igl/arap.cpp)
and [`cotmatrix`](https://github.com/libigl/libigl/blob/fef4d6da6a192c91eed6b269c3e9c420c495907a/include/igl/cotmatrix.cpp).
The algorithm uses a local rotation per vertex and fits edge differences
to the average of the two rotations applied to the rest edge. The global
step solves a cotangent Laplacian system with fixed boundary data.

Derived for driven skin. The local linear maps are available from skinning.
Keep the skeleton's maps, including helper stretches. For rest points q, driven positions p and
skin Jacobians J, the desired change on edge ij is

    b_ij = (J_i + J_j) (q_i - q_j) / 2 - (p_i - p_j).

With positive cotangent stiffness K, vertex area A and local screening length
r, the displacement d solves

    (K + diag(A / r²)) d = sum_j w_ij b_ij.

The mass term keeps the result near the driven surface. A cross section's
radius supplies a local length scale. This geometric prior has no population
validation. Uniform rescaling multiplies
area and radius squared by the same factor. A rigid motion of the entire
patch gives zero residual. Fixed rows have zero displacement.

For each family use the RMS distance from its bone line, with each corner
weighted by one third of its triangle area times the family's skin share.
Each helper contributes to its own family's moment. Blend squared lengths by
joint share at each vertex. A rigidly weighted vertex or one with zero
blended radius supplies fixed boundary data. This lets the neck approach
the fixed face continuously as the head takes a larger share of the skin.

## Global reconstruction

The cotangent stiffness is positive semidefinite as the sum of the squared
piecewise-linear gradients integrated over rest triangles. Every free row
has a positive mass penalty. The resulting system is positive definite,
so conjugate gradients can solve it. Local relaxation alone left sharply
different displacements across neighbouring small triangles in an elevated
arm. Correcting the longest stretches one triangle at a time then moved this
error between faces.

Notay (2010), [An aggregation-based algebraic multigrid method](https://etna.ricam.oeaw.ac.at/vol.37.2010/pp123-146.dir/pp123-146.pdf).
Compare PyAMG d2afa8f210edbff4aa50e8c05929a89d65fe03ad,
[pairwise aggregation](https://github.com/pyamg/pyamg/blob/d2afa8f210edbff4aa50e8c05929a89d65fe03ad/pyamg/aggregation/aggregate.py),
[the V cycle](https://github.com/pyamg/pyamg/blob/d2afa8f210edbff4aa50e8c05929a89d65fe03ad/pyamg/multilevel.py)
and [preconditioned conjugate gradients](https://github.com/pyamg/pyamg/blob/d2afa8f210edbff4aa50e8c05929a89d65fe03ad/pyamg/krylov/_cg.py).

Derived here. Pair free vertices greedily by their strongest remaining
attractive edge divided by the geometric mean of the endpoint diagonals.
Piecewise constant prolongation P copies a correction to a pair. Its
transpose sums residuals on the pair. Assemble each coarse operator as
P-transpose K P, including the screening term in K. Start the correction
at zero. A forward Gauss-Seidel sweep, recursive coarse correction and
backward sweep give a symmetric preconditioner. Treat the three coordinates
as one block-diagonal system for the step lengths and residual test.

## Principal stretch

Wang et al., [Multi-Resolution Isotropic Strain Limiting](https://graphics.berkeley.edu/papers/Wang-MRI-2010-12/Wang-MRI-2010-12.pdf),
section 3, measure deformation in a triangle's isometric rest coordinates.
Compare InteractiveComputerGraphics PositionBasedDynamics at
10a70bc146a97873dc3c8fef372f5217e010542e,
[`solve_StrainTriangleConstraint`](https://github.com/InteractiveComputerGraphics/PositionBasedDynamics/blob/10a70bc146a97873dc3c8fef372f5217e010542e/PositionBasedDynamics/PositionBasedDynamics.cpp#L548-L647)
for the gradient and successive position corrections.

Derived for a static pose. The largest singular value of the 3 by 2
deformation gradient F is the longest image of any unit rest direction.
If v attains it, Fv is a linear combination of the triangle's corners
with coefficients a, b and c summing to zero. The gradient of the largest
singular value at each corner is its coefficient times the unit vector
along Fv. Repeated singular values admit either maximizing direction.

Minimize the integrated squared excess over the target. Multiply the
gradient by rest area and excess and sum the contributions at each
corner. One symmetric multigrid cycle spreads the correction over the
screened surface. Compare Su, Boyd and Candès,
[A Differential Equation for Modeling Nesterov’s Accelerated Gradient Method](https://web.stanford.edu/~boyd/papers/pdf/ode_nest_grad.pdf),
equation 6, for extrapolation between successive gradient steps. The
coefficient starts at zero on every pose. Constraints can compete with
anchors and the iterations have a finite budget. Remeasure the assembled
surface.

The Human target of two follows the existing [ramp law](../generalization.md)
and its [failure-strain source](ni-annaidh-2012-skin-failure.md). Pose
projection precedes contact and expression deltas. It has no integration
step or state carried from another frame.
