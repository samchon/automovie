# src/render/AutoMovieGeometryRenderMaterial.ts#AutoMovieGeometryRenderMaterial.alphaMode

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deriving effective render `alphaMode` (preferring authored `alphaMode`, else selecting `"blend"` when `opacity < 1` and `"opaque"` otherwise) in `src/internal/render-material/renderAlphaMode.ts` so Render, Viewer, and validation share one rule.

Earlier checks passed in `src/render/AutoMovieGeometryRenderMaterial.test.ts` (earlier results, `3/3` with the `resolveRenderMaterial.ts` candidate loop that avoids intermediate arrays and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; reads only `alphaMode` and `opacity` with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar material classification.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; exact `opacity < 1` vs `1` / `null` / `undefined` boundary behavior previously verified directly in `src/render/AutoMovieGeometryRenderMaterial.test.ts` (earlier result `3/3` (with `resolveRenderMaterial.ts` zero-intermediate-array candidate loop)).
- Approximation: Reviewed and inapplicable; exact enum rule.

Earlier checks passed in `src/render/AutoMovieGeometryRenderMaterial.test.ts` (earlier results, `3/3` with the `resolveRenderMaterial.ts` candidate loop that avoids intermediate arrays and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free helper with no caches.

Earlier checks passed in `src/render/AutoMovieGeometryRenderMaterial.test.ts` (earlier results, `3/3` with the `resolveRenderMaterial.ts` candidate loop that avoids intermediate arrays and 6354/6354 across Geometry).

- satisfied: true

# src/render/AutoMovieGeometryRenderMaterial.ts#AutoMovieGeometryRenderMaterial.defaultMaterial

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the canonical default linear surface coefficients (`baseColor`, `metallic`, `roughness`) for parts with no assigned material in `src/internal/render-material/defaultRenderMaterial.ts`.

Earlier checks passed in `src/render/AutoMovieGeometryRenderMaterial.test.ts` (earlier results, `3/3` with the `resolveRenderMaterial.ts` candidate loop that avoids intermediate arrays and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; returns the three default linear surface properties directly.
- Shape construction: Reviewed and inapplicable; constant material record.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; linear RGB coefficients in `[0, 1]`.
- Approximation: Reviewed and inapplicable; exact default constant.

Earlier checks passed in `src/render/AutoMovieGeometryRenderMaterial.test.ts` (earlier results, `3/3` with the `resolveRenderMaterial.ts` candidate loop that avoids intermediate arrays and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no mutable shared state (fresh record or immutable constant).

Earlier checks passed in `src/render/AutoMovieGeometryRenderMaterial.test.ts` (earlier results, `3/3` with the `resolveRenderMaterial.ts` candidate loop that avoids intermediate arrays and 6354/6354 across Geometry).

- satisfied: true

# src/render/AutoMovieGeometryRenderMaterial.ts#AutoMovieGeometryRenderMaterial.resolveMaterial

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The package root and render barrel expose the direct lookup. `src/internal/render-material/resolveRenderMaterial.ts` scans declarations for one ID. `resolveRenderMaterialCandidates.ts` also serves `prepareRenderMaterialTable.ts` through the Render material operations re-export. Render's `buildMaterialLibrary.ts` uses the first conflicting candidate for its diagnostic path. A missing ID has no candidate. Only the direct wrapper throws the refusal message.

The previous public result in `src/render/AutoMovieGeometryRenderMaterial.test.ts` was 3/3 on an earlier working tree. The earlier Geometry suite recorded 6354/6354. Neither covers the changed result or its Render consumer.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Direct lookup collects only declarations matching the ID. The prepared caller groups requested IDs and preserves missing outcomes. Neither path constructs shapes or aggregates mass.
- Shape construction: Material identity depends on the complete record. No mesh, joins or tessellation can settle a conflict.
- Spatial queries: Model names are ordered by code unit. No spatial pruning or surface witness applies.
- Coupling: For K identical candidates, a running minimum needs K − 1 model comparisons, K − 1 structure comparisons and no sorted copy or suffix. The previous path sorted K candidates and copied K − 1 references even on success. Only a conflict requires the full sorted diagnostic. Its first entry now supplies the witness without a second minimum scan.
- Numerical decisions: `sameRenderMaterialRecord.ts` compares defined own members recursively and primitives by equality. Ordered overlay and pattern arrays must agree in length and every element. An array differs from an object with numeric keys. Identity skips traversal and record comparison allocates no filtered key arrays. The first mismatch stops structure comparisons. All declaring models still appear in the ordered refusal. There are no geometric predicates.
- Approximation: No digest or tolerance stands in for record equality. Absent and undefined members have the same declared comparison semantics.

The public identical, missing and conflicting cases need current results. Compare candidate and property permutations against a fully sorted control including the material reference, first witness and refusal text. No work count has been measured on this revision.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The direct operation retains no table. Render requests one table for its material library and consumes each resolution and conflict witness together. A missing declaration must remain distinguishable from a conflict. Geometry and Render need current comparisons after adding, editing and removing declarations, reversing model order, reordering overlays and restoring the inputs. The earlier suite cannot establish one preparation per request or zero duplicate resolution in the consumer.

- satisfied: false
