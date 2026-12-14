# Diagnosing motion and surface errors

Use these cases to separate errors that can produce the same frame. Each comparison changes one input and predicts an observable result. The cases are proposals for [PR #5016](https://github.com/samchon/automovie/pull/5016). No upstream model, dataset or benchmark ran here.

## Where does the limb first deviate?

Compare the displayed action alone, the composed motion before packing, the decoded keys and the interpolated [Gallery track](../../gallery/src/scenes/SceneTrack.ts) at the same times. Include the actual end of a shortened final interval. A source elbow flip and a playback error can occur together. Test the jump between source keys separately from the bone length between decoded keys.

### Can two matching poses launch a foot?

In [Motion-Matching](https://github.com/orangeduck/Motion-Matching/blob/57b7250e0d34a4e456a34d47e24c2f05fdcc711e/spring.h#L162-L187), a transition carries the current position and velocity offsets into the next difference. Its [contact controller](https://github.com/orangeduck/Motion-Matching/blob/57b7250e0d34a4e456a34d47e24c2f05fdcc711e/controller.cpp#L813-L874) switches between a moving input and a fixed point with zero velocity. Interrupt a blend halfway through and compare the displayed state just before the second cut with the new entry. Omitting the residual offset loses motion already on screen. For a moving support, test zero velocity relative to the support at a held anchor.

For a kneel followed by a rise, inspect the outgoing and incoming [continued fits](../../packages/motions/src/internal/frame-composition/prepareContinueHumanFrameWithCodec.ts) separately. A synthetic scalar control isolates the [one-sided derivative](../../packages/engine/src/internal/keyframes/motion-sampling/prepareSamplePoseVelocity.ts) from the [finite decay](../../packages/engine/src/internal/keyframes/motion-sampling/prepareInertializeOffset.ts).

1. Inject a 1 mm terminal step into a stationary source. Its last three positions are −1, −1 and 0 mm. Start a stationary destination at zero. At spacing h = 1 ms the outgoing derivative is (3 × 0 − 4 × (−1) + (−1)) mm / (2h) = 1.5 m/s. Matching cut positions hide this rate difference.
2. For blend duration T = 0.2 s the zero-position offset v t (1 − t/T)⁴ peaks at T/5 = 40 ms. Its peak is 24.576 mm. Halving h with the same terminal step doubles the peak. A continuous constant-speed ramp with the same initial rate keeps the peak unchanged.
3. Compare the isolated endpoint with its left limit, then the composed cut, T/5 and T. For a rotation, apply the scalar calculation in radians to a single axis and measure the resolved foot separately. A multi-joint foot need not peak at T/5.

### Did the elbow change branches before packing?

For a reversal such as `powder-room` between samples 75 and 76 at 12 Hz, bisect the original time interval and retain the time of the largest elbow increment at each resolution. A large increment at 768 Hz alone cannot distinguish a jump from a rapid sweep. Compare shoulder S, elbow E, wrist W and the authored pole direction in one frame of reference. If W coincides with S, the reach axis itself is undefined. Otherwise set a = (W − S) / ‖W − S‖.

| Quantity | What a small value means |
| --- | --- |
| Elbow radius r = ‖a × (E − S)‖ | The arm approaches collinearity. At fixed shoulder and wrist a swivel change Δψ moves the elbow by 2r sin(\|Δψ\|/2) for the shortest angle. A large swivel alone can exaggerate a small displacement. |
| Reference magnitude ‖a × p‖ for unit pole p | The [conventional reference](https://github.com/rpiRobotics/stereo-sew/blob/d6917478037b924e1292e65a8f52398da3948851/IK_helpers/sew_conv.m#L23-L33) loses direction. With r still large, crossing the pole can reverse the elbow across the entire swivel circle. |

To isolate the second case, sweep a across p with the same elbow radius. Compare the [stereographic reference](https://github.com/rpiRobotics/stereo-sew/blob/d6917478037b924e1292e65a8f52398da3948851/IK_helpers/sew_stereo.m#L41-L50) with orthogonal unit vectors R and V. Its zero-swivel direction is the normalized vector ((a − R) × V) × a. The [singular ray](https://arxiv.org/abs/2307.13122) now lies at a = R. Choose R outside the sweep and re-express the starting elbow in that basis before comparing motion. Reusing a numerical swivel angle after changing the reference can itself move the elbow.

If both measures stay away from zero, compare the selected [arm trajectory](../../packages/motions/src/internal/arm-trajectory/prepareHumanArmChainContinued.ts) with the other feasible branches at the same target. [MoveIt](https://github.com/moveit/moveit2/blob/10448d435b19a59d2346a0f5fed0efb9e7ac6dee/moveit_core/robot_state/src/cartesian_interpolator.cpp#L72-L108) compares forward kinematics at a joint midpoint with a Cartesian midpoint and subdivides on disagreement. For a curved authored path use its actual midpoint target. Check the elbow independently because two branches can put the wrist at the same point.

### Why can a rigid upper arm shrink between keys?

With a fixed shoulder and an arm of length L turning through angle θ, the midpoint of the world-space elbow chord lies L cos(θ/2) from the shoulder. A 90° turn of a 300 mm arm gives 212.13 mm. A rigid midpoint stays 300 mm away. Repeat with a translated shoulder and compare elbow minus shoulder to cancel the translation.

1. Recover each endpoint in the parent frame. Godot [multiplies the inverse parent pose by the child pose](https://github.com/godotengine/godot/blob/4c311cbee68c0b66ff8ebb8b0defdd9979dd2a41/scene/3d/skeleton_3d.cpp#L586-L596). For rigid keys, its [inverse](https://github.com/godotengine/godot/blob/4c311cbee68c0b66ff8ebb8b0defdd9979dd2a41/core/math/transform_3d.cpp#L35-L43) and [product](https://github.com/godotengine/godot/blob/4c311cbee68c0b66ff8ebb8b0defdd9979dd2a41/core/math/transform_3d.cpp#L188-L197) reduce to rotating the child minus parent position by the inverse parent rotation and multiplying the inverse parent rotation by the child rotation. Keep both original world transforms available during conversion.
2. Interpolate locally. ozz [uses linear translation and normalized linear rotation](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/sampling_job.cc#L446-L451). Godot [uses spherical interpolation](https://github.com/godotengine/godot/blob/4c311cbee68c0b66ff8ebb8b0defdd9979dd2a41/core/math/transform_3d.cpp#L96-L110). Test a quarter turn at one quarter of the interval to distinguish them. Both give 45° at halfway, but only spherical interpolation gives 22.5° at one quarter.
3. Rebuild [parent before child](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/local_to_model_job.cc#L92-L99) at the query time. For a three-link chain, rotate the root and bend the middle joint about a different axis to expose reversed multiplication.

Normalize decoded quaternions before inversion and interpolation. Godot [negates the second quaternion for a negative dot product](https://github.com/godotengine/godot/blob/4c311cbee68c0b66ff8ebb8b0defdd9979dd2a41/core/math/quaternion.cpp#L113-L145). At exactly zero, the two half-turns have opposite midpoints. A source sample inside the interval can disambiguate them. With endpoints alone, applying [SciPy’s sign convention](https://github.com/scipy/scipy/blob/e29dcb65a2040f04819b426a04b60d44a8f69c04/scipy/spatial/transform/_rotation.pyx#L109-L118) to the relative quaternion chooses a repeatable axis by making its first nonzero vector component positive when the scalar is zero. This fixes representation ambiguity but cannot recover the intended path.

| Input | Discriminating check |
| --- | --- |
| Fixed local offset | Rotate the offset by the interpolated parent and add the parent position. Check both decoded endpoints and the midpoint against the packing precision. Negating a quaternion must leave the pose unchanged. |
| Changing local offset | Compare the two recovered vectors before blending. Equal lengths alone allow a direction change and a shorter linear midpoint. Distinguish authored translation from an inconsistent parent frame before imposing a rigid length. |
| Partial hierarchy | An [ozz subtree update](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/include/ozz/animation/runtime/local_to_model_job.h#L84-L107) needs the ancestor transform in the output. Supply it at the same time or treat the disconnected branch as a world root. In the latter case only links within the branch have a length guarantee. Compare shuffled entry orders and repeated names in separate figures. |

### Can a bone leave the box between keys?

[PBRT](https://github.com/mmp/pbrt-v4/blob/20e41fd83789f12550e2c31b2047898c9e20e46c/src/pbrt/util/transform.cpp#L1064-L1118) tests coordinate extrema inside an animated transform. Its [small-rotation shortcut](https://github.com/mmp/pbrt-v4/blob/20e41fd83789f12550e2c31b2047898c9e20e46c/src/pbrt/util/transform.cpp#L390-L399) can omit a shallow arc. A 300 mm arm rotating from −1° to +1° around the vertical reaches about 0.046 mm beyond both endpoint projections on its midpoint direction.

For a linear parent origin, a constant-speed parent rotation R(u) and a linear local offset d(u) over u in [0, 1], bound the deviation from the endpoint chord analytically. Set Δd = d₁ − d₀ and Ωv = θ (a × v) for the unit local rotation axis a and total angle θ in radians. Differentiating R(u)d(u) twice gives R(u)(Ω²d(u) + 2ΩΔd). The rotation preserves length and the inner vector is affine, so its maximum norm M occurs at an endpoint. The [linear interpolation error](https://dlmf.nist.gov/3.3.E5) in each coordinate is at most M u(1 − u)/2, hence M/8. For θ = 0 this padding vanishes.

Add the parent origin's own chord error if it follows a curve. A product of local rotations generally has a changing world axis. The single-axis bound then needs a separate derivation, as does normalized linear interpolation with its varying angular speed.

## Foot sliding and missed contacts

Start with the [leg planner](../../packages/motions/src/internal/nonhuman-locomotion/leggedPose-operations/planLeggedPose.ts) for support intervals and the [pose resolver](../../packages/engine/src/kinematics/AutoMovieEngineSkeletonPose.ts) for world positions. For a handshake, use the authored contact interval and the two palm anchors. Record the worst time and side of each event boundary.

### Can a stationary foot miss its target?

[Human Motion Diffusion Model](https://arxiv.org/abs/2209.14916) predicts the sample directly so training can penalize geometric errors. In the [optional foot loss](https://github.com/GuyTevet/motion-diffusion-model/blob/ef8edce6a53c6ab19e53b4d4dcf15bc0bc60a778/diffusion/gaussian_diffusion.py#L1317-L1333), the reference ankles and feet select low-displacement intervals. Only those intervals contribute predicted joint motion to the penalty. This branch targets the rot6d representation on HumanAct12 and UESTC. Its cutoff is per frame.

On a planted interval, express the sole anchor in the support frame at each sample. Let its position be p(t) and the authored target be a. Compare three signals.

| Perturbation | Expected observation |
| --- | --- |
| Move the support and foot together | World displacement changes. Support-relative displacement stays zero. |
| Offset the foot by a constant 5 mm parallel to the support | Speed stays zero. Maximum distance from a is 5 mm. |
| Slide 10 mm uniformly in 0.5 s | Speed is 20 mm/s at both 30 and 60 Hz. Displacement per frame halves at 60 Hz. |

Compute speed from consecutive positions divided by their actual time gap. Exclude pairs straddling lift-off or touchdown. Compare each side of a cut separately. Selecting the interval from the measured foot would let a fast slip escape the check.

### Did the root or the arm move?

[DeepMimic](https://arxiv.org/abs/1804.02717) combines imitation with a task objective. Its [imitation reward](https://github.com/xbpeng/DeepMimic/blob/1f915c52fcd4b95b5f5f15b759ae91bd81e9a801/DeepMimicCore/scenes/SceneImitate.cpp#L59-L115) separates pose, velocity, end effectors and root. It measures horizontal end-effector offsets from each root and vertical position against the ground.

Keep the [SDK refusal fixture](../../test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts) as a control with no grip. In a separate synthetic handshake with contact, translate one actor horizontally by 10 mm after resolving the pose. Their root-relative hand position stays fixed while the world-space hand separation vector changes by 10 mm. Translate both actors equally and the separation vector stays fixed. Record root displacement, local hand error and the world-space separation vector independently.

### How far can a rotation error move a fingertip?

The Animation Compression Library distinguishes [runtime transform composition and error measurement](https://github.com/nfrechette/acl/blob/a4ef5899d69e924b33029af4ff9abdb4e3115c7e/docs/error_metrics.md#L30-L37). Its [shell construction](https://github.com/nfrechette/acl/blob/a4ef5899d69e924b33029af4ff9abdb4e3115c7e/includes/acl/compression/transform_metrics.h#L115-L128) places probes on three axes and a diagonal. The [test](https://github.com/nfrechette/acl/blob/a4ef5899d69e924b33029af4ff9abdb4e3115c7e/tests/sources/compression/test_transform_metrics.cpp#L124-L160) samples additional directions. A finite probe set can miss the worst direction.

Compare [motion samples](../../packages/engine/src/motion/AutoMovieEngineMotionSampling.ts) with a single rigid hinge. For angular error θ and perpendicular distance r to the hinge axis, the point displacement is 2r sin(|θ|/2) for the shortest angle. At 1° it is about 1.75 mm at 0.1 m and 10.47 mm at 0.6 m. A point on the axis stays fixed. Test both lengths and the on-axis control at a key and halfway to the next key. Repeat in reverse query order. For a chain, measure the composed attachment position directly.

## Shape, collision and draw geometry

Compare [polygon modules](../../packages/render/src/internal/polygon-body/buildHumanPolygonParts.ts) and [canonical solids](../../packages/human/src/internal/canonical-body/canonical-solids/humanCanonicalSolidsBuild.ts) in the same frame. Retain module and ring IDs. Coincident points on different parts can otherwise hide a missing part.

### Which inputs invalidate the rest geometry?

[Expressive Body Capture](https://arxiv.org/abs/1904.05866) describes the SMPL-X articulated body model. Its [skinning implementation](https://github.com/vchoutas/smplx/blob/1265df7ba545e8b00f72e7c557c766e15c71632f/smplx/lbs.py#L209-L250) derives joint positions from the shaped mesh, adds pose-dependent offsets and blends transforms. The order exposes a dependency even for a rigid mannequin.

Resolve two synthetic rigs with the same bone names and different forearm lengths in the order A, B, A. Compare each wrist and module endpoint with a fresh resolution of that rig. Then change only elbow angle. Length must survive the angle change, and the second A must recover the first A. Count rest preparations separately from pose evaluations. Keep the two rigs distinct even if their topology is identical.

### Can a distance check miss an inverted or absent face?

[PyTorch3D](https://arxiv.org/abs/2007.08501) supports batches with different geometry sizes. Its [Chamfer loss](https://github.com/facebookresearch/pytorch3d/blob/590f1630a5c83e053d7f34af2b2c0b4cb3794282/pytorch3d/loss/chamfer.py#L104-L137) matches nearest points and can take the absolute cosine of paired normals. The [reduction](https://github.com/facebookresearch/pytorch3d/blob/590f1630a5c83e053d7f34af2b2c0b4cb3794282/pytorch3d/loss/chamfer.py#L240-L280) allows one direction or both. With the maximum reduction it excludes normals. The [L2 neighbor routine](https://github.com/facebookresearch/pytorch3d/blob/590f1630a5c83e053d7f34af2b2c0b4cb3794282/pytorch3d/ops/knn.py#L144-L155) returns squared distances.

Use three collinear samples at 0, 1 and 2 mm and remove the last sample. Every remaining point still has a zero-distance match in the original. The reverse maximum is 1 mm². Take the square root before reporting a length. Separately reverse one triangle without moving any vertices. Matched normals change from dot product +1 to −1, while absolute cosine and point distances stay unchanged. Use face IDs for that comparison. Point samples alone cannot certify triangle coverage.

### Does mesh adjacency excuse an overlap?

The [CGAL polygon mesh manual](https://doc.cgal.org/latest/Polygon_mesh_processing/index.html) describes self-intersection queries. The [shared-edge branch](https://github.com/CGAL/cgal/blob/172aae39f218cfe9bb05b58dc1190b9f40b8f9b8/Polygon_mesh_processing/include/CGAL/Polygon_mesh_processing/self_intersections.h#L253-L329) checks coplanarity and orientation. The [output contract](https://github.com/CGAL/cgal/blob/172aae39f218cfe9bb05b58dc1190b9f40b8f9b8/Polygon_mesh_processing/include/CGAL/Polygon_mesh_processing/self_intersections.h#L702-L714) reports each degenerate face as its own pair.

Use two triangles sharing the edge from (0,0) to (2,0) in one plane. Put the first apex at (0,2). Move the second apex from (1,−1) to (1,0) to (1,0.5). Expect edge contact only, a degenerate second triangle, then positive-area overlap. Record degenerate IDs and distinct intersecting pairs separately. Check the same pairs after an index permutation.

### Is a signed distance still a length?

[Jacobson, Kavan and Sorkine-Hornung](https://users.cs.utah.edu/~ladislav/jacobson13robust/jacobson13robust.pdf) use generalized winding numbers to segment imperfect meshes. In [libigl's 3D distance calculation](https://github.com/libigl/libigl/blob/fef4d6da6a192c91eed6b269c3e9c420c495907a/include/igl/signed_distance.cpp#L119-L142), one branch multiplies unsigned distance by 1 − 2w for winding number w. The fast branch uses the absolute winding number. With fractional w the factor can change the magnitude.

Start with an outward-oriented tetrahedron and an interior probe away from every face. Reverse all faces. The unsigned nearest distance must stay fixed. Record winding number and branch separately. Remove one face and repeat. For an open module, compare the unsigned distance to an independent point-to-triangle calculation before interpreting a near-zero signed value as surface contact.

### Did remapping preserve all attributes?

[meshoptimizer](https://meshoptimizer.org/) places vertex-fetch optimization after index ordering. Its [remap](https://github.com/zeux/meshoptimizer/blob/d1118a0a6d2713376923ec142158487102245a79/src/vfetchoptimizer.cpp#L7-L27) assigns a new index on first encounter. With six input vertices and indices (4,2,4,1,2,5), the first-use order is (4,2,1,5) and the rewritten stream is (0,1,0,2,1,3). This is an indexing example with a repeated corner, unsuitable for a triangle-area benchmark.

Give vertices 4 and 2 equal positions and different normals. Expand both streams by corner and compare position, normal and part identity before timing anything. On a real module record referenced vertices, bytes uploaded and draw time separately. Changing vertex order alone need not reduce the number of referenced vertices.

## Source and data terms

The links below identify the terms inspected for each source. The examples above use synthetic inputs. A code license alone gives no evidence about the terms of a separate download.

| Source | Scope of the reference |
| --- | --- |
| stereo-sew and MoveIt | [SEW reference directions](https://github.com/rpiRobotics/stereo-sew/blob/d6917478037b924e1292e65a8f52398da3948851/LICENSE) and [Cartesian subdivision](https://github.com/moveit/moveit2/blob/10448d435b19a59d2346a0f5fed0efb9e7ac6dee/moveit_core/robot_state/src/cartesian_interpolator.cpp#L1-L30) use BSD licenses. |
| PBRT | [Apache 2.0](https://github.com/mmp/pbrt-v4/blob/20e41fd83789f12550e2c31b2047898c9e20e46c/src/pbrt/util/transform.cpp#L1-L3) for the transform implementation. |
| Motion-Matching | [MIT code](https://github.com/orangeduck/Motion-Matching/blob/57b7250e0d34a4e456a34d47e24c2f05fdcc711e/LICENSE). The cut example needs no animation database. |
| ozz-animation | [MIT code](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/LICENSE.md). The two-key example needs no sample asset. |
| Godot and SciPy | [Godot code](https://github.com/godotengine/godot/blob/4c311cbee68c0b66ff8ebb8b0defdd9979dd2a41/LICENSE.txt) and [SciPy code](https://github.com/scipy/scipy/blob/e29dcb65a2040f04819b426a04b60d44a8f69c04/LICENSE.txt). The synthetic turn uses no imported rig. |
| MDM | [MIT code](https://github.com/GuyTevet/motion-diffusion-model/blob/ef8edce6a53c6ab19e53b4d4dcf15bc0bc60a778/LICENSE). The [authors distinguish dependencies and datasets](https://github.com/GuyTevet/motion-diffusion-model/blob/ef8edce6a53c6ab19e53b4d4dcf15bc0bc60a778/README.md#L540-L543). Checkpoint permissions remain unverified here. |
| DeepMimic | [MIT code](https://github.com/xbpeng/DeepMimic/blob/1f915c52fcd4b95b5f5f15b759ae91bd81e9a801/LICENSE). The [motion directory](https://github.com/xbpeng/DeepMimic/blob/1f915c52fcd4b95b5f5f15b759ae91bd81e9a801/README.md#L192-L195) is separate from the reward calculation. No clip or trained policy is needed. |
| Animation Compression Library | [MIT](https://github.com/nfrechette/acl/blob/a4ef5899d69e924b33029af4ff9abdb4e3115c7e/LICENSE) for the library. |
| SMPL-X | [Restricted noncommercial terms](https://github.com/vchoutas/smplx/blob/1265df7ba545e8b00f72e7c557c766e15c71632f/LICENSE#L17-L23) for the cited research software. The [project](https://smpl-x.is.tue.mpg.de/) lists distinct model and body licenses. |
| PyTorch3D | [BSD software license](https://github.com/facebookresearch/pytorch3d/blob/590f1630a5c83e053d7f34af2b2c0b4cb3794282/LICENSE). |
| CGAL | The [specific header](https://github.com/CGAL/cgal/blob/172aae39f218cfe9bb05b58dc1190b9f40b8f9b8/Polygon_mesh_processing/include/CGAL/Polygon_mesh_processing/self_intersections.h#L9) identifies GPL-3.0-or-later or a commercial license. |
| libigl | The [distance file](https://github.com/libigl/libigl/blob/fef4d6da6a192c91eed6b269c3e9c420c495907a/include/igl/signed_distance.cpp#L5-L7) identifies MPL 2.0. |
| meshoptimizer | [MIT](https://github.com/zeux/meshoptimizer/blob/d1118a0a6d2713376923ec142158487102245a79/LICENSE.md) for the library. |
| AMASS | The [archive paper](https://arxiv.org/abs/1904.03278) describes fitting multiple motion-capture collections to a common representation. The [dataset terms](https://amass.is.tue.mpg.de/license.html) specify noncommercial scientific research. Record the source collection and subject when comparing clips across sessions. |
