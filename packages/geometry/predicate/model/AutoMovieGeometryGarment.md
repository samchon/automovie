# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.ringCenter

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ringCenter` computes the mean position of a garment ring's declared vertices directly in `src/model/AutoMovieGeometryGarment.ts`, falling back to `AutoMovieGeometryVector3.mean` when the per-axis Neumaier accumulation overflows. It serves every admitted ring and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ring's mean XYZ point in the wearer frame is produced.
- Shape construction: No shape is constructed; vertices are accumulated per coordinate.
- Spatial queries: No spatial query is performed.
- Coupling: Per-axis compensated sums and overflow fallback are coupled so every axis reports one mean convention.
- Numerical decisions: Neumaier correction retains small displacements under cancellation; overflow triggers the shared binary64 vector mean fallback.
- Approximation: The mean is exact to binary64 compensated summation; no statistical approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads the supplied points once with local accumulation and no cache; it does not mutate the ring.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.measureThickness

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measureThickness` delegates to `src/internal/garment-cut/measureGarmentThickness.ts#measureGarmentThickness`, measuring each draw triangle's full thickness including material and plies and returning maximum thickness and optional mean ply stacks. It handles every admitted topology/pattern and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only base thickness, per-triangle thickness array and optional mean ply counts plus maximum are produced.
- Shape construction: No mesh is built; each triangle thickness is resolved from pattern layers and panels.
- Spatial queries: No spatial query is performed; per-triangle layer data is read directly.
- Coupling: Panel material, ply fields and base thickness are coupled into one measured thickness per triangle.
- Numerical decisions: Thickness and ply averages use binary64 arithmetic; an empty cut returns the base thickness as maximum.
- Approximation: Ply fields report mean ply count per triangle and thickness follows the pattern's layered law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The measurement reads topology and pattern arrays directly with no retained cache.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.heldParticles

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`heldParticles` delegates to `src/internal/garment-cut/heldGarmentParticles.ts#heldGarmentParticles`, listing each held particle, its hold and flat distance below its opening. It serves every admitted cut/topology pair and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the held particle records are produced.
- Shape construction: No shape is constructed; cut holds and topology particles are inspected.
- Spatial queries: Flat distances are measured between held particles and opening rims using the stored coordinates.
- Coupling: Hold classification and distance below opening are coupled per held particle so each record matches its hold.
- Numerical decisions: Distances use binary64 arithmetic; non-held particles are excluded exactly.
- Approximation: Distances are flat planar metrics as named, not projected arc lengths; no further approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads the supplied cut and topology without caching or mutation.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.install

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`install` delegates to `src/internal/garment-cut/installCut.ts#installCut`, registering the cut operation once per compiler registry and returning its request-scoped caller. It applies to every admitted registry and computes no geometry or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the registry-bound cut request function is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Registry identity and registered cut request are coupled in the returned caller.
- Numerical decisions: No numerical decision is made.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The registration owns the cut operation per registry (one shared compiler-owned store) and returns a request-scoped caller; Geometry predicate code adds no hidden cache of its own.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.coarsen

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`coarsen` delegates to `src/internal/garment-cut/coarsenGarment.ts#coarsenGarment`, re-sewing a cut garment with fewer particles and refusing a spacing that does not coarsen or loses an opening. It handles every admitted cut/spacing and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the coarsened garment control or refusal result is produced.
- Shape construction: The cut is re-sewn on a coarser spacing by the garment cut builder; original cut is not mutated.
- Spatial queries: No spatial query is performed beyond resewing topology in the cut's existing frame.
- Coupling: Spacing, seam preservation and opening retention are coupled in the re-sew decision.
- Numerical decisions: Spacing comparisons and refusal conditions use binary64; losing an opening or not coarsening yields an error result.
- Approximation: Coarsening intentionally changes particle resolution while preserving topology/opening invariants; refusal reports when not possible.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call builds a new coarsened control from the supplied cut with no cache or input mutation.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.prepareFinish

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareFinish` delegates to `src/internal/garment-finish/finishGarments.ts#finishGarments`, dividing cloths along their curves and forming edge thickness for one wearer's layered cloth set. It handles every admitted layer/level/tolerance combination and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the finished surfaces' faces, flat metres, point placement closure and shade closure are produced.
- Shape construction: Cloth triangles are subdivided by levels along cloth curves and rims are swept with their thickness; layered cloths are prepared together to avoid curve crossing.
- Spatial queries: No spatial query is performed; surfaces are indexed from cut topology and finish states.
- Coupling: Layer thickness, subdivision levels and tolerance are coupled in the shared finish so rim curves and face coordinates match.
- Numerical decisions: Subdivision and flat metre coordinates use binary64; a free-edge cloth without positive tolerance raises RangeError.
- Approximation: Faces are divided `levels` times as requested; rims follow the thickness profile rounded within tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The finished surface records are built once per call and shared by the returned position and shade closures; no global cache is used.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.resolveSite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveSite` delegates to `src/internal/garment-cut/resolveGarmentSite.ts#resolveGarmentSite`, returning the active site place for fastened closures or the base place. It handles every admitted site/fastened list and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the selected site record with its active place is produced.
- Shape construction: No shape is constructed; the site's stop list is scanned against the fastened set.
- Spatial queries: No spatial query is performed.
- Coupling: Closure stop order and fastened ids are coupled so the last shut stop wins.
- Numerical decisions: Stop selection uses ordered comparison of declared stops, no tolerance.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads the supplied site and fastened list per call with no cache or mutation.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.readSite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`readSite` delegates to `src/internal/garment-cut/readGarmentSite.ts#readGarmentSite`, reading a named site's frame from only its own particles under the active closure fastening, returning null when its face or mouth is folded to nothing. It serves every admitted site/particle accessor and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the site rigid transform or null is produced.
- Shape construction: The frame axes are derived from the site's particle positions and declared surface axes; only the site's own particles are sampled.
- Spatial queries: Particle positions are read through the supplied accessor for the site's indices only; no global particle scan.
- Coupling: Fastening resolution and particle frame construction are coupled so the read site matches the active closure stop.
- Numerical decisions: Frame vectors and rotation are built in binary64; a collapsed site returns null rather than an unnormalizable frame.
- Approximation: Frame orientation follows the declared axis convention from the sampled site particles; no extra fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads particles through the caller's accessor per call with no retained cache; it does not mutate the site.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.rimWeights

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`rimWeights` delegates to `src/internal/garment-cut/rimWeights.ts#rimWeights`, computing normalized chord-length barycentric weights around a closed 3D polygonal rim, each vertex taking half its two incident chord lengths over total perimeter. It serves every admitted rim and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the normalized rim weight list is produced.
- Shape construction: Edge chord lengths are computed from consecutive rim points around the loop; no mesh is built.
- Spatial queries: Only adjacent rim vertices are read.
- Coupling: Incident chord lengths and perimeter normalization are coupled so weights sum to one around the closed rim.
- Numerical decisions: Chord lengths use binary64 with shared hypotenuse/kernel-safe distance rules; degenerate perimeter follows the helper's refusal or zero rule.
- Approximation: The chord weights are exact for the polygonal rim representation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The computation is per call with no retained state or cache.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.namePart

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`namePart` delegates to `src/internal/garment-cut/nameGarmentPart.ts#nameGarmentPart`, naming the model part drawing a garment layer or one form of its solid. It covers every admitted layer/solid/form combination and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the deterministic part name string is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Naming convention is shared by garment part placement and lookup so generated ids agree.
- Numerical decisions: Form ordinals are carried into the identifier exactly; no numeric tolerance.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is pure and stateless with no cache.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.placeSolids

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`placeSolids` delegates to `src/internal/garment-cut/placeGarmentSolids.ts#placeGarmentSolids`, placing a cut garment's solids onto its cloth as model parts with materials and carriers, omitting folded or absent sites with `omitted`. It handles every admitted garment cut, cloth positions and fastened ids and computes no volume or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the placed solids/parts, omitted list and carrier placements are produced.
- Shape construction: Each solid's site is resolved with fastening and read from cloth positions, then placed with its frame and material from the cut; no new solid geometry is synthesized.
- Spatial queries: Site frames come from the cloth's site particles at the supplied positions only; no global spatial search is run.
- Coupling: Cloth positions, fastened closures and cut site definitions are coupled so each placed solid's carrier matches the posed site.
- Numerical decisions: Positions and frames use binary64 site/triangle interpolation from supplied coordinates; omitted folded sites are excluded exactly.
- Approximation: Placed solids follow the cut's site definition and the given particle positions without additional fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads the supplied cut, positions and fastening once per call with no retained cache; omitted sites are reported rather than skipped silently.

- satisfied: true
