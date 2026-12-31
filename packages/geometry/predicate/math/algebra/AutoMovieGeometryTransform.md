# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.identity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns canonical `IAutoMovieTransform` identity construction in `src/internal/rigid-transforms/transform/identity.ts` so every caller building scene nodes shares one unit-scale `(1, 1, 1)` constructor without caller-specific rules. Earlier checks verified exact fields and non-aliasing fresh allocation in `src/math/algebra/AutoMovieGeometryTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `transform/identity.ts`; constructs only the fresh `{ translation, rotation, scale }` identity record.
- Shape construction: Reviewed and inapplicable; transform record literal.
- Spatial queries: Reviewed and inapplicable; constant-time allocation.
- Coupling: Reviewed and applied with zero arithmetic.
- Numerical decisions: Reviewed and applied; exact IEEE-754 integers `0` and `1` previously verified in `AutoMovieGeometryTransform.test.ts`.
- Approximation: Reviewed and inapplicable; exact constant transform.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with no shared singleton; returns fresh `translation`, `rotation`, and `scale` objects (`a !== b`, `AutoMovieGeometryTransform.test.ts:10-18`). Direct construction builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.of

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns assembling `IAutoMovieTransform` records from existing translation, rotation, and optional scale in `src/internal/rigid-transforms/transform/of.ts` without caller-specific rules. Earlier checks verified reference preservation of supplied sub-records and fresh default unit scale in `src/math/algebra/AutoMovieGeometryTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `transform/of.ts`; retains caller-supplied `translation`, `rotation`, and explicit `scale` by reference and allocates `{ x: 1, y: 1, z: 1 }` only when `scale` is omitted.
- Shape construction: Reviewed and inapplicable; record assembly only.
- Spatial queries: Reviewed and inapplicable; constant-time record assembly.
- Coupling: Reviewed and applied with zero arithmetic.
- Numerical decisions: Reviewed and inapplicable; copies references and unit-scale defaults previously verified in `AutoMovieGeometryTransform.test.ts`.
- Approximation: Reviewed and inapplicable; exact assembly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls; avoids duplicating supplied sub-records while allocating a fresh default unit scale when omitted (`AutoMovieGeometryTransform.test.ts:20-29`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.facing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns building a right-handed unit-scale transform whose `+Y` aligns with `out` and `+X` aligns with orthogonalized `along` in `src/internal/rigid-transforms/transform/facing.ts` without caller-specific rules. Earlier checks passed across arbitrary axes, omitted `along`, orthonormality, right-handedness, and zero/parallel refusals in `src/math/algebra/AutoMovieGeometryTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/rigid-transforms/transform/facing.ts` (earlier result `45/45` after reducing reads from `12` to `3`): uses one Duff orthonormal basis when `along` is omitted without redundant normalization.
- Shape construction: Reviewed and inapplicable; rigid frame builder.
- Spatial queries: Reviewed and inapplicable; constant-time frame math.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; previously verified across arbitrary facing directions and omitted `along` in `AutoMovieGeometryTransform.test.ts` (earlier result `45/45`).
- Approximation: Reviewed and inapplicable; exact orthonormal frame construction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; returns a fresh `IAutoMovieTransform` (`AutoMovieGeometryTransform.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit of `transform/facing.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.axis

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading one unit local basis axis (`"x"`, `"y"`, or `"z"`) of a transform in its parent's space in `src/internal/rigid-transforms/transform/axis.ts` without caller-specific rules. Earlier checks passed across all three axes on arbitrary facing frames for unit length, mutual orthogonality, and right-handedness in `src/math/algebra/AutoMovieGeometryTransform.test.ts` (123 earlier Space cases passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `transform/axis.ts`; computes the single requested rotation-matrix column directly from `frame.rotation` (`x`, `y`, `z`, `w`) with zero temporary basis object allocation and zero unused cross-product terms (123 earlier Space cases passed).
- Shape construction: Reviewed and inapplicable; single basis vector read.
- Spatial queries: Reviewed and inapplicable; constant-time vector read.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; exact quaternion column formula verified for unit length and orthogonality to `1e-12` in `AutoMovieGeometryTransform.test.ts`.
- Approximation: Reviewed and inapplicable; exact basis axis rotation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; allocates only the returned basis vector (`AutoMovieGeometryTransform.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit of `transform/axis.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.compose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns composing a child `IAutoMovieTransform` under a parent's rotation and translation while preserving the child's scale in `src/internal/rigid-transforms/transform/compose.ts` without caller-specific rules. Earlier checks verified rigid parent composition and preserved child scale ignoring parent scale in `src/math/algebra/AutoMovieGeometryTransform.test.ts` (123 earlier Space cases passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `transform/compose.ts`; evaluates `of(add(parent.translation, rotateVector(parent.rotation, child.translation)), normalize(multiply(parent.rotation, child.rotation)), { ...child.scale })` directly without allocating a throwaway `prepareCompose` closure or wrapper frames.
- Shape construction: Reviewed and inapplicable; transform composition.
- Spatial queries: Reviewed and inapplicable; constant-time composition.
- Coupling: Reviewed and applied in closed form without applying `parent.scale` per contract.
- Numerical decisions: Reviewed and applied; renormalizes composed rotation and copies `child.scale` cleanly (`AutoMovieGeometryTransform.test.ts`).
- Approximation: Reviewed and inapplicable; exact rigid composition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; clones `child.scale` so caller edits do not alias and evaluates directly without throwaway closure overhead (`AutoMovieGeometryTransform.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit of `transform/compose.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true
