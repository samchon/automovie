# Lewis et al. 2000, pose space deformation

Lewis J P, Cordner M, Fong N. "Pose Space Deformation: A Unified Approach to Shape Interpolation and Skeleton-Driven Deformation." Proceedings of SIGGRAPH 2000, 165-172, doi:10.1145/344779.344862. Read from the first author's copy at http://www.scribblethink.org/Work/PSD/PSD.pdf (sections 1 to 6 and figures 1 to 10).

## Licence

Paper copyright ACM, author's copy for personal use. Read for the technique; no code accompanies it.

## What it says

- Skeleton subspace deformation (linear blend skinning) places a point on the line between its rigidly transformed copies, so it collapses at the elbow and wraps the forearm under twist; no weights can produce a shape outside that subspace (section 2.3.2, figures 1 to 3).
- A pose is the configuration of the controls that moved from their default values; the pose space is spanned by their variation, and a joint whose two frames both move is read as one self-relative angle (section 4.1, "Definitions").
- The sculpted deformation is stored as a displacement in the local coordinate frame, so rigidly articulated motion gives zero displacement, and it is interpolated over the pose space by scattered interpolation (section 4, "Define").
- The interpolant is a sum of radial basis functions, `d(x) = sum_k w_k phi(||x - x_k||)` (equation 1). The weights solve `Phi^T Phi w = Phi^T d`, which makes the surface pass through every example; a singular system means two examples at one pose (sections 3.2 and 4.1, "Solve").
- A smooth `phi` gives a smooth interpolant; the Gaussian `phi(r) = exp(-r^2 / 2 sigma^2)` is preferred because the deformation approaches zero away from the examples and the falloff width is selectable. The animator places the examples and sets `sigma`, shared or per control (sections 3.2 and 4.1).
- Shepard's method, a weighted average with weights summing to one, is rejected because its derivative vanishes at the examples and it extrapolates to the examples' average instead of to rest (section 3.1, figure 4).
- The deformation depends on the configuration alone. Each joint region is interpolated in the subspace of the joints that shape it: an elbow in the one-dimensional space of its angle, a shoulder in two or more (section 5.1, figures 8 and 9).
- The path through key shapes is monotone and smooth where shape interpolation is piecewise linear (section 5.2, figures 7 and 10).
- Cost: `n` examples need one `n x n` solve at setup, and evaluation is `n` kernel lookups (section 4.2).

## Limits

- Kinematic only; accuracy rests on the sculpted examples, not on simulation (sections 2.4 and 6).
- The paper leaves the representation of rotations to the rig (section 4.1, last paragraph). Interpolating rotations needs a well-behaved parameterization, which it does not give.
- An RBF interpolant can overshoot between examples, and the paper reports no bound; boundedness has to come from the rig (a clamp of the weights, for instance).

## Use

AutoMovie's pose-space drivers (`IAutoMovieHelperDriver`) apply the technique to helper joints instead of vertex displacements, as MetaHuman's RBF solvers do. Each example names a pose of its source joint and the turns, slides and scales it gives helper joints in their parents' frames. The Gaussian kernel and the solve follow equation 1. The weights are clamped to [0, 1] and normalized, MetaHuman's guard against overshoot. A frame's helpers depend on that frame's pose alone, so two pose histories that meet at one pose give one result.
