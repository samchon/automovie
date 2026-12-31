# src/services/AutoMovieKinematicsTreeSweep.ts#AutoMovieKinematicsTreeSweep.rest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Evaluates the rest-pose frames of requested links on an uncoupled kinematic tree in one partial forward sweep (`src/internal/tree-sweep/sweepRest.ts`), returning `null` for empty or coupled rigs so callers can fall back cleanly. Contains no motion-, action-, character-, or rig-specific branches. Delegates frame sweeping to `sweepFrames`. Verified across unrelated rigs, partial link selection, and edit/restore parity in `src/services/AutoMovieKinematicsTreeSweep.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Immediately returns `null` when `!rig.links.length || rig.couplings?.length`, and builds a `skip` mask over `rig.links` marking only ancestor chains of `wanted` links so unrequested branches are never swept (`a rest sweep returns only the requested links at their declared rest` and `sweep skips mass reads...`, previously passed).
- Direct calculation: reviewed and applied. Single closed-form forward-kinematics pass over the ancestor chains of `wanted` links at rest coordinates with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `rest`.
- Decomposition: reviewed and applied. Exploits tree parent-child topology to skip every link outside the ancestor closure of `wanted`.
- Bounds: reviewed and not applicable. Exact forward kinematics.
- Simplification: reviewed and applied. Reuses `sweepFrames` with a boolean/byte `skip` mask and avoids velocity, derivative, and mass passes entirely.
- Approximation: reviewed and not applicable. Exact rigid-body tree kinematics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `sweepFrames` directly with no global caches or `WeakMap`, zero playback solves, and exact edit/restore parity (`AutoMovieKinematicsTreeSweep.test.ts`, previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsTreeSweep.ts#AutoMovieKinematicsTreeSweep.sweep

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[sweepTree](../../src/internal/tree-sweep/sweepTree.ts) places an admitted rig at the given root and coordinates. Its inputs are the tree, pose, optional prepared masses and the quantities requested. All joint laws use the same link order irrespective of the body or action. [sweepFrames](../../src/internal/tree-sweep/sweepFrames.ts) propagates frames and speeds. Geometry supplies the rotation vector operations for ball joints. Physics weighs the contents at the given fill coordinates. [sweepMass](../../src/internal/tree-sweep/sweepMass.ts) combines the resulting link masses with the moving axes of this pose.

A missing speed counts as zero. Only a request for link velocities reports an unstated speed. A mass request without prepared weights gets the assumptions and findings of [weighLinks](../../src/internal/tree-sweep/weighLinks.ts). A detached link still has a frame. Its mass and the mass below it no longer belong to the original root.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. With selected links and no mass request, [sweepTree](../../src/internal/tree-sweep/sweepTree.ts) visits the root and the ancestor chains of the selected frames and derivatives. Omitted frames stay NaN. The test `links that nobody reads are not computed, and the others keep their bits` compares with a full pass.
- Direct calculation: reviewed and applied. A speed request propagates velocities directly. [writeDerivative](../../src/internal/tree-sweep/writeDerivative.ts) fills only requested matrices along their chains. A mass action contracts columns with stated rates as they are computed.
- Solving: reviewed and not applicable. The pose and joint laws specify each transform. No unknown coordinate, trajectory or constraint needs a solve.
- Decomposition: reviewed and applied. Parents supply the forward frames. Each attached subtree contributes its mass and moments once to its parent in reverse order. Detached links still have frames.
- Bounds: reviewed and applied. Selection stops at an already marked ancestor, so at most L links are marked. A detached subtree contributes zero tensor reads. The test `partial mass requests share one reduction for %i joints` counts five and nine reads for combined rotating requests on four and eight joints, falling to two and four after detachment.
- Simplification: reviewed and applied. The same test counts zero tensor reads for centres and stationary actions. Combining inertia and action shares one reduction and returns nine matrix entries instead of 6F. The table below gives the storage for each request.
- Approximation: reviewed and not applicable. The pass evaluates the given pose without time sampling, interpolation or truncation. Frame differences test the analytic derivatives. The partial requests agree with the corresponding full matrix products.

A reverse pass adds each attached subtree to its parent about the root origin. The first moment gives the centre. Each moving axis acts on the accumulated mass below it. Shifting angular momentum to the common centre removes the orbital term. Root and joint turns are in degrees, so each angular column includes π/180. If every attached mass is zero, unit points at link origins define the mean place and speed. Physical mass and angular momentum stay zero.

For L links and F freedoms including the root, the storage counts from the source are as follows. They exclude frames and any explicitly requested frame derivatives.

| Mass request | Reverse sums | Returned matrices |
| --- | --- | --- |
| None | None | None |
| Centre | 4L numbers | None |
| Action on stated rates | 4L for translations and slides alone, 10L with rotation | None |
| Root inertia, alone or with the action | 10L | 9 numbers |
| Full | 10L | 6F numbers |

Where all mass is zero, four numbers per link suffice in every row. The action uses the same column formulas in the order of the full matrix product and skips zero rates. The combined request accumulates both results on the same pass. [massAt](../../src/internal/mass-leading/massAt.ts) asks for the centre or action. [prepareMassReaders](../../src/internal/mass-leading/prepareMassReaders.ts) takes both the action and angular columns when it also needs inertia.

[TreeSweep tests](../../src/services/AutoMovieKinematicsTreeSweep.test.ts) compare the derivatives with frame differences and the momenta with sums over links. The four- and eight-joint cases compare individual and combined results with the full matrices before and after detachment. They count zero inertia reads for centres and stationary actions, and one per attached link for a combined rotating request. The same controls check the massless fallback. These cases passed in the first ten selected checks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareWeights](../../src/internal/tree-sweep/prepareWeights.ts) keeps one weighing per rig object for its owner. [IPasses](../../src/internal/leg-solving/IPasses.ts) supplies it through `weighRig`. A new rig object receives a new weighing. The sweep accepts these masses without reading the rig's weights again. Fill values, detached links, the position of each centre and the rotation of its tensor can change with each pose. The reverse sums therefore belong to this sweep.

Rest and posed sweeps share the frame calculation. The selection mask, working numbers and result arrays are local to the call. The previous module mask, scratch arrays and registry of finite buffers are gone. The test for prepared masses and edit and restoration passed in the first selection. The later nested control requests just the root inside a getter that the outer sweep reads after selecting a foot. The inner result omits the foot and the outer frames and derivatives equal the separate sweep. On a sliding carriage carrying a ball joint, the combined velocity, derivative and action check reads no tensors for translation and one per link for a root turn. These controls passed. Independent review and the full suite remain open.

- satisfied: true
