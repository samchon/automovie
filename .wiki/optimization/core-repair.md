# Core failures in the motion profile campaign

The [unit job on `0d8b3aeaf3`](https://github.com/samchon/automovie/actions/runs/49385631704/job/151995796554) returned a swivel seed for the default elbow and failed the combined assertion for a hidden component and a gap. The log omitted the extraction diagnostics. The explanation below follows the field and the grid in the [two cases](../../packages/core/src/geometry/AutoMovieCoreMetaball.test.ts).

## Elbow range

Under [the bone contract](../../packages/interface/src/skeleton/IAutoMovieBone.ts), a null override keeps the default elbow range. Two unit links reaching (0, −1, 1) form a right angle. The elbow can flex 90° and its twist leaves the distal link direction unchanged. The [seed suite](../../packages/core/src/internal/motion-kinematics/kinematicsPrepareReadHingedChainSeed.test.ts) checks that solution and then enables abduction to exercise the refusal on the same target. The solver stays unchanged.

In ozz-animation [`IKTwoBoneJob` at `744eb9d99f60`](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc), the caller supplies the normalized middle axis. AutoMovie derives eligibility from the effective joint range before constructing a swivel.

## Field coverage

With spacing 0.6 m, the lattice samples at x = 0.6 and 1.2 m lie inside the two lobes. Density drops to 0.746496 at x = 0.8 m. The interval check therefore cannot certify that edge. Farther along the same row, linear interpolation on the diagonal from (1.8, 0, 0) to (2.4, 0.6, 0.6) puts the crossing outside both unit supports. The gradient vanishes there at density zero. Only a stationary point at density one indicates a singular surface.

The [extractor](../../packages/core/src/internal/metaball/extractMetaball.ts) reports both the missing normal and the accumulated coverage uncertainty even when traversal stops. Recovery receives all findings. Only a completed mesh that passes inspection can accompany a failure, as in the separate hidden-component case.

Blender [`vertid` at `93044e114a5`](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/blenkernel/intern/mball_tessellate.cc#L965) calls `converge` before evaluating the normal. Refining crossings would change vertex positions and field evaluation counts. This repair keeps interpolation and budgets fixed.

The next batch must check both suites, including the stationary saddle, budget exhaustion, partial mesh and both grid diagnostics. The revised cases have no execution result yet.
