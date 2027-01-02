# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.IWork.reserve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IWork.reserve` is the caller-supplied scratch reservation callback consumed by the reduction engine (`src/internal/mesh-reduction/reduceMeshWithWork.ts` and helpers). It returns a release function and must hold the requested bytes until release; no geometry is created by the callback. It is part of the shared reduction budget contract in Geometry and requires no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the caller's scratch reservation/release is requested; the reduction engine calls it before allocating live typed scratch so the owner controls storage.
- Shape construction: Inapplicable; storage admission only, no shape or face constructed by the contract.
- Spatial queries: Inapplicable; no spatial query.
- Coupling: The returned release function is coupled to allocation lifetime; the engine must call it when scratch is no longer needed.
- Numerical decisions: The `bytes` request is a nonnegative byte count supplied by the engine; no geometry arithmetic.
- Approximation: No approximation; byte reservation is exact bookkeeping.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reservation applies only within the owning reduction request and must be released; there is no shared/global cache associated with the interface itself.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.IWork.debit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IWork.debit` is the caller-supplied resource charging callback consumed by the reduction engine; it charges `"operations"` or `"traversed"` by `count` and may throw/refuse through the owner. It owns work/resource accounting in the reduction contract and performs no volume, mass or inertia calculation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only logical reduction steps and traversed source bytes are charged; the callback itself performs no geometry work.
- Shape construction: Inapplicable; the charge does not construct shapes.
- Spatial queries: Inapplicable; resource accounting for work units.
- Coupling: The reduction engine couples operation/traversal charges to actual work performed; charging before work allows refusal/limits to stop the request.
- Numerical decisions: `count` is a numeric work amount with documented default; no geometric numeric decisions.
- Approximation: No approximation; charge accounting is exact for the engine's declared steps/bytes.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Charges are per reduction request and are not cached globally; no retained state belongs to the interface.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.IPrepared.reduceCertified

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IPrepared.reduceCertified` is implemented by the snapshot returned from `prepareCertifiedReduction` (`src/internal/mesh-reduction/prepareCertifiedReduction.ts`) and exposed through `AutoMovieGeometryMeshReduction.prepare`. It reduces the snapshotted source under an error limit and optional candidate-only additional locks. It owns certified reduction on a prepared snapshot in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a reduced mesh plus a camera-independent geometric error certificate; the prepared source surface is reused and candidate locks are scoped to this call.
- Shape construction: Reduction removes vertices while preserving the source surface within `error`; locked boundaries/groups stay, and the certificate records the two-sided geometric error.
- Spatial queries: The prepared source's search structure is used for candidate/error evaluation; trees are built once for the snapshot as documented.
- Coupling: One-shot base locks, per-candidate additional locks, face groups and the geometric error bound are coupled into both reduced output and certificate; retries can lock violating vertices.
- Numerical decisions: Certified geometric error decisions use the reduction's binary64 error bounds and certificate logic; the certificate is independent of camera view.
- Approximation: The geometric error certificate bounds the surface deviation by `error`; reduction is skipped when expected uses are unprofitable (`prepareCertifiedReduction`), and no camera-independent pixel claim is made here.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The prepared source snapshot (positions/groups/base locks) is reused across `reduceCertified`/`certify`/`certifyAttributes` calls; candidate-specific additional locks do not mutate the snapshot. No global cache exists.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.IPrepared.certify

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IPrepared.certify` is implemented by the prepared snapshot from `prepareCertifiedReduction`, checking a supplied candidate tier against the original source and base locks. It owns independent geometric certification in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only a certificate for the supplied tier is requested; the original source snapshot and its locks are reused.
- Shape construction: The candidate's triangles/vertices are compared against the source surface; the function does not construct a reduced mesh.
- Spatial queries: Uses the prepared source surface/search structure to bound two-sided geometric distance; candidate foreign/unsupported cases are reported in the certificate.
- Coupling: Source snapshot, base locks, candidate mesh and error limit are coupled into the certified result; independent certification validates a tier produced elsewhere.
- Numerical decisions: Binary64 geometric error bounds and certificate decisions in `prepareCertifiedReduction`/certification helpers; no camera or pixel assumptions.
- Approximation: Certificate decision bounds the candidate surface error against `error`; refused/unresolved cases fail certification rather than silently accepting.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Uses the snapshot's prepared source surface and keeps it unchanged; no per-candidate global cache or hidden state.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.IPrepared.certifyAttributes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IPrepared.certifyAttributes` is implemented by the prepared snapshot from `prepareCertifiedReduction`, checking vertex attribute and normal streams over both whole surfaces. It owns certified attribute comparison in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests an attribute certificate (per-member or whole-row limits, normal turns) for a tier; only supplied streams are compared.
- Shape construction: Inapplicable; compares existing source and tier streams, including between-vertex surface points (turned diagonals), without constructing new geometry.
- Spatial queries: Corresponding points bounded by the supplied `distance`; the source surface/search structure from the snapshot supports the comparison.
- Coupling: Attribute limits, normals' angle/slack limits, corresponding-point distance and the tier's vertex mapping are coupled; undecided comparisons are refused and violating vertices listed.
- Numerical decisions: Bounded division refinement for normal turns (slack until excess within slack), degree limits from 180, refused tier/foreign vertices reported with sentinel 180; deterministic binary64 bounds.
- Approximation: Certificates are conservative bounds; undecided comparisons fail certification rather than being accepted, and refinement stops at stated limits.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Uses the prepared snapshot's source data and leaves it immutable; attribute/normal requests do not cache results globally.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepare` forwards the source request (without `error`) to `src/internal/mesh-reduction/prepareCertifiedReduction.ts#prepareCertifiedReduction`, snapshotting positions, groups and one-shot locks once for several tiers. It owns shared certified-reduction preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one reusable prepared snapshot; source arrays/groups/locks are copied once and the source surface/search tree are built lazily on first geometric request.
- Shape construction: No reduction happens yet; snapshot validation/admission prepares later surface comparison, with expected-uses/min-uses gating retained for profitability.
- Spatial queries: The first geometric request prepares the source surface and an unmatched triangle requests the search tree, per the contract; later tiers reuse it.
- Coupling: One-shot locks, face groups and expected-use gating are coupled into the snapshot; source edits require replacing the reader.
- Numerical decisions: Binary64 snapshot/error infrastructure prepared once; invalid requests reject through `prepareCertifiedReduction`.
- Approximation: No geometry is approximated at preparation; later certificates bound error against the snapshot.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned snapshot is explicitly retained and reused across tiers (`reduceCertified`, `certify`, `certifyAttributes`); source surface/search tree builds are deferred and cached per snapshot only, with no global cache.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.reduce

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`reduce` forwards positions/indices, error and optional `work` limits to `src/internal/mesh-reduction/reduceMeshWithWork.ts#reduceMeshWithWork` or `reduceMesh.ts`/`compactReduced.ts`. It owns uncertified vertex reduction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a reduced mesh within `error`; work counts charged through `IWork` when supplied.
- Shape construction: Vertices are removed while keeping open-edge ends and vertices whose reduced surface would exceed `error`, with no vertex movement; compact indices/vertices are emitted in source order.
- Spatial queries: Candidate/error evaluation uses the reduction's surface search structure; the optional work limits stride traversal/operations.
- Coupling: Error bound, boundary preservation and candidate locking are coupled so the returned reduced mesh stays within the declared distance; work/scratch limits are propagated to the owner for refusal.
- Numerical decisions: Binary64 error distances and certificate-free reduction decisions in the mesh-reduction engine.
- Approximation: The operation guarantees source-vertex distance to the reduced surface within `error`; it does not certify full face interpolation (that is `reduceCertified`), and the doc states vertices move never.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; when `work` is supplied the caller's limits are consumed, not cached, and the returned arrays are caller-owned with no global state.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.reduceCertified

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`reduceCertified` prepares the request via `prepareCertifiedReduction(request)` and calls its `reduceCertified(request.error)`, returning the reduced tier with its camera-independent geometric certificate. It owns one-shot certified reduction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a certified reduced tier; the source snapshot/surface is prepared once for this call and reduction runs under the error limit and locked boundaries/groups.
- Shape construction: Same reduction mechanics as `IPrepared.reduceCertified`, with group-boundary locks and skipped reduction when `expectedUses < minUses`.
- Spatial queries: Source surface/search tree built during preparation for this call; used for geometric error evaluation.
- Coupling: Expected-use profitability, locked vertices/groups and error bound are coupled into the returned result/certificate.
- Numerical decisions: Two-sided geometric error certificate computed in binary64 bounds; certificate is camera-independent.
- Approximation: Geometric certificate bounds surface error; skipped unprofitable reduction returns the full source without setup cost.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The request snapshot is created once and used only by this call unless the caller explicitly uses `prepare`; no global cache is retained.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.certify

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`certify` forwards positions, indices, a candidate reduced mesh, error and optional lock/group options to `prepareCertifiedReduction({...}, true)`, whose `certify` returns an independent camera-independent certificate. It owns standalone geometric certification in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests certification of an externally supplied candidate; the source snapshot/surface is prepared once for this check.
- Shape construction: Inapplicable; candidate and source are compared without constructing a new reduction.
- Spatial queries: Prepared source surface/search structure supports the two-sided geometric error bound.
- Coupling: Source mesh, candidate tier, locked boundaries/groups and error are coupled into the certification; invalid/foreign candidates refuse.
- Numerical decisions: Binary64 two-sided interior geometric error bound and lock enforcement in `prepareCertifiedReduction`/certification helpers.
- Approximation: Certification only succeeds when the candidate lies within `error` under the two-sided interior bound; otherwise a refusal certificate is returned.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; explicit `prepare` exists for sharing a snapshot across several certifications. No global cache.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.certifyProjectedError

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`certifyProjectedError` forwards the geometric certificate and view parameters to `src/internal/mesh-reduction/certifyProjectedMeshError.ts#certifyProjectedMeshError`, certifying projected pixel error separately from geometric reduction. It owns shared projected-error certification in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a projected pixel-error certificate for a specific view; the view supplies camera/depth/shading parameters used to convert the geometric bound.
- Shape construction: Inapplicable; the certificate bounds existing reduced-vs-source geometry, no new geometry is constructed.
- Spatial queries: Projected view tests use the supplied view's depth/silhouette/shading admissions to decide whether the projected bound can be certified; unproved views reject reduction.
- Coupling: Geometric certificate bounds, view depth bound, pixel limit and exact/shading/silhouette qualifications are coupled; missing positive depth bound or ownership change rejects.
- Numerical decisions: Deterministic binary64 projected bound and comparison against pixel limit in `certifyProjectedMeshError.ts`.
- Approximation: Only certified views pass; unproved views (no positive depth, exact passes, shading violations, silhouette ownership change, or pixel error above limit) reject rather than returning a weak claim.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; consumes the supplied certificate/view and returns a new certificate with no retained/global cache.
- satisfied: true
