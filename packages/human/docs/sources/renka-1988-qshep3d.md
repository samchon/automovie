# Renka 1988, modified Shepard interpolation in three dimensions

R. J. Renka, "Multivariate interpolation of large sets of scattered data", ACM Transactions on Mathematical Software 14(2), 1988, pp. 139-148, and its Algorithm 661, "QSHEP3D: quadratic Shepard method for trivariate interpolation of scattered data", the same issue, p. 151. The Fortran listing was read from Netlib's `toms/661` (1,638 lines, SHA-256 `a8d941736a823e4e9718a46faefba3ef9848e8faa8e51fbf6fa7ddfcbe190f29`), in full for `QSHEP3`'s header and `QS3VAL`.

## Licence

ACM's Collected Algorithms licence. Read as an algorithm only; no code was copied.

## What it says

- The interpolant is `Q = sum_k W_k Q_k / sum_k W_k` over the nodes, with `Q_k` a nodal function that takes the node's value at the node.
- The weight of node `k` is `W_k = ((R_k - d_k)_+ / (R_k d_k))^2`, with `d_k` the distance to the node and `(R_k - d_k)_+` zero past the radius. `W_k` is undefined at the node itself, and `Q` tends to the node's value there.
- `R_k` is chosen per node so that `NW` nodes lie within it. For a large node set the recommended `NW` is 32 (`1 <= NW <= min(40, N - 1)`).
- `Q_k` is a quadratic fitted by weighted least squares to the closest `NQ` nodes, with weights like `W_k`, and 17 recommended.
- A uniform cell grid (`NR` cells per axis, about `(N / 3)^(1/3)`) finds each point's nodes without searching them all.
- `QSHEP3` accepts a nodal least-squares system when its smallest triangular diagonal, with the linear columns scaled by the inverse root mean square node distance, times the radius reaches `DTOL = 0.01`. Burkardt's Fortran 90 conversion `toms661.f90` (SHA-256 `315e3ba76b727b077812fbe163ffce34e22c987f4a95b1ec5405d61dd3a19263`) sets `DTOL` at line 197 and tests it at line 417.

## Used for

`src/internal/face-units/bindHumanFaceUnits.ts` binds a skin's face to HM08's surface warped onto it, sampled at 1 mm, by these weights over the 32 closest samples. It makes two changes:

- The radius is the 33rd closest distance at the bound vertex, not a radius per node. A skin vertex lies millimetres off HM08's surface after the landmark spline, outside the nodes' own radii.
- No nodal function is fitted, since a quadratic fitted across a fissure's two sides would carry one side's motion onto the other. The weights instead fit one linear function at the vertex, in the tangent plane of the samples its class admits, by moving least squares ([Levin 1998](levin-1998-moving-least-squares.md)). A tangent direction takes a slope only where `QSHEP3`'s conditioning test accepts it.

A uniform grid of 3 mm cells stands in for Renka's cell grid.
