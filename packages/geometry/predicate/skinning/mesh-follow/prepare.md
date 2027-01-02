# src/skinning/mesh-follow/prepare.ts#prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` forwards its arguments to `src/internal/mesh-follow/operations/prepareMeshFollow.ts#prepareMeshFollow`, binding points to a neutral sheet for repeated poses while reusing supplied topology and bounds. The returned binder accepts points, optional face anchors, held indices and a seed-error limit, covering every admitted sheet binding; it calculates no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared binder and per-call point bindings are produced.
- Shape construction: Sheet indexing and bounds are prepared once; held points follow anchors directly and adjustable points use direct attachment or the lattice field by the seed-error rule.
- Spatial queries: Binding locates face placements through the prepared sheet index and local traversal without rebuilding topology.
- Coupling: Seed-error limit, output precision, held indices and anchors are coupled so the chosen direct/lattice bindings meet the stated precision for the final positions.
- Numerical decisions: Binary64 distances and squared errors decide binding; the positive finite seed-error limit is compared against summed coordinate differences in output precision before settlement.
- Approximation: The lattice seed is kept only when its summed difference from direct attachment fits the limit; contact is checked on final positions rather than assumed during binding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared topology and bounds are reused across binder calls and poses; callers can supply existing topology and bounds to avoid rebuilding, and no hidden global cache exists.

- satisfied: true
