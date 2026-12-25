# src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.ts#AutoMovieGeometryPhysicalInertiaTensor.prepareCompute

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareCompute`, `preparePhysicalInertiaTensor`, `preparePhysicalPrincipalInertia`, `readPhysicalParallelAxisInertia`, `PHYSICAL_INERTIA_BASIS`, `rotateVector`, `VECTOR_ROTATION_RESCALE`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareCompute` (src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.ts:25) is decided solely by the supplied masses, principal moments, placements, reference point and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareCompute`, `preparePhysicalInertiaTensor`, `preparePhysicalPrincipalInertia`, `readPhysicalParallelAxisInertia`, `PHYSICAL_INERTIA_BASIS`, `rotateVector`, `VECTOR_ROTATION_RESCALE`, `hypotBinary64`) was read in full. Method: rigid-body principal inertia similarity transform `R diag(I) R^T` plus Steiner's parallel-axis theorem `m ((r . r) I_3 - r r^T)` (Goldstein, Poole & Safko, *Classical Mechanics*, Ch. 5; `@reference` at `src/internal/physical-inertia/preparePhysicalInertiaTensor.ts`). Constants: `9` is the 3x3 entry count; `16` (`VECTOR_ROTATION_RESCALE`) is the least power of two exceeding `1 + 4 + 8` quaternion cross-term bound so scaling is exact. No tolerance or iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.test.ts across unrelated rigid shapes (slender rod, flat plate, triaxial box, point masses), scales (`1e-2` to `1e2`), arbitrary rotations, rigid translations, empty assemblies (zero 3x3 tensor) and nonfinite input propagation.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.ts#AutoMovieGeometryPhysicalInertiaTensor.prepareSpin

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSpin`, `preparePhysicalInertiaSpin`, `preparePhysicalPrincipalInertia`, `readPhysicalParallelAxisInertia`, `PHYSICAL_INERTIA_BASIS`, `rotateVector`, `VECTOR_ROTATION_RESCALE`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareSpin` (src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.ts:51) is decided solely by the supplied part, rotation, angular velocity and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSpin`, `preparePhysicalInertiaSpin`, `preparePhysicalPrincipalInertia`, `readPhysicalParallelAxisInertia`, `PHYSICAL_INERTIA_BASIS`, `rotateVector`, `VECTOR_ROTATION_RESCALE`, `hypotBinary64`) was read in full. Method: intrinsic rigid-body angular momentum `L = (R diag(I) R^T) omega` (Goldstein, Poole & Safko, *Classical Mechanics*, Ch. 5; `@reference` at `src/internal/physical-inertia/preparePhysicalInertiaSpin.ts`). Constants `0..8` are the flat 3x3 matrix entry indices; `16` (`VECTOR_ROTATION_RESCALE`) is the power-of-two quaternion rotation rescale bound. No tolerance or iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.test.ts across unrelated rigid shapes (slender rod, flat plate, asymmetric triaxial blocks), scales (`1e-2` to `1e2`), rest and arbitrary rotations, detached return values and nonfinite centre propagation.

- satisfied: true
