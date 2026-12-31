# src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.ts#AutoMovieGeometryPhysicalInertiaTensor.prepareCompute

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareCompute` sums the inertia of rigid parts about one point. Physics reads it in `link-inertia/combineLinkMass.ts` for the links of a mechanism and Human in `figure-rig/figureLinks.ts` for those of a figure. Geometry's own `combineMassProperties` uses the same function. A part is a mass, three moments and a placement, so nothing tells a limb from a crate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The tensor alone is returned. No principal axes are solved, and no volume or shape is read.
- Shape construction: Reviewed and inapplicable. The parts arrive as masses and moments.
- Spatial queries: Reviewed and inapplicable. Every part contributes, so there is nothing to prune.
- Coupling: Reviewed and applied. The parts add independently by the theorem of parallel axes.
- Numerical decisions: Reviewed and corrected. `src/internal/physical-inertia/preparePhysicalPrincipalInertia.ts` used nine sums for the turned tensor of a part, and two mirrored entries could differ in their last bit. It now forms six sums and writes three of them twice, which saves 3N sums for N parts and makes the turned part symmetric to the bit.
- Approximation: Reviewed and inapplicable. The sum is the law itself. Its rounding is a few epsilons of the greatest term.

`src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.test.ts#places dense tensors, reads spin and finds principal axes` compares nine entries with fractions over 169 that were worked out by hand. It passed locally. No case asks for exact symmetry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Masses and moments are read once at preparation. Centres and rotations are read at each call, because they move. One preparation therefore serves every placement, and a changed mass or moment asks for a new one without touching a shape. The returned rows are new and belong to the caller, so no earlier call reaches a later answer.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.ts#AutoMovieGeometryPhysicalInertiaTensor.prepareSpin

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSpin` gives the angular momentum of one part about its own centre, from its principal moments, its turn and the velocity that the caller states. It is the inertia tensor of `prepareCompute` applied to a vector, for a caller that holds the moments and wants the product without the tensor. No force, contact or step of time enters, so nothing is simulated. Compiled motion supplies the velocity from Kinematics, and Physics changes it. `packages/physics/src/internal/loose-simulation/readMomentum.ts` forms the same quantity from the whole tensor that its joined bodies keep, where principal axes would first have to be solved for.

Three moments describe any rigid part. `src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.test.ts#varies unrelated rigid shapes, scales and axes consistently across compute and spin` passed locally.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and corrected. `src/internal/physical-inertia/preparePhysicalInertiaSpin.ts` used to form the whole turned tensor and add that of a displacement which is always zero. It now turns the velocity into the principal frame, forms three products and turns the result back.
- Shape construction: Reviewed and inapplicable. The part arrives as moments.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and applied. In the principal frame each axis has its own moment, so the momentum follows directly from the velocity.
- Numerical decisions: Reviewed and inapplicable. Nothing is compared, and mass and place are not read because they do not enter the result.
- Approximation: Reviewed and inapplicable. Both forms state the same product.

The control is the spin (1152, −669, 2368) / 169, worked out by hand from the tensor in `src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.test.ts#places dense tensors, reads spin and finds principal axes`. In the same file `#varies unrelated rigid shapes, scales and axes consistently across compute and spin` moves a part far away and changes its mass, which may change no bit of its spin. Both passed locally.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The three moments are read once at preparation. The rotation and the velocity arrive with each call, so a turned part needs no new preparation and a changed moment does. Each call returns a new vector and leaves nothing behind.

- satisfied: true
