# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.identity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`identity` forwards to `src/internal/rotation/quaternion.ts#identity`, returning a fresh identity quaternion `(0,0,0,1)`. It owns quaternion value construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the identity quaternion is requested; constant allocation.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: None beyond the fixed identity field values.
- Numerical decisions: Exact identity binary64 fields.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh record per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`create` forwards four components to `src/internal/rotation/quaternion.ts#create`, storing them as given without normalization. It owns quaternion record creation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One fresh quaternion is requested; constant field assignment.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Components are stored exactly as supplied; no normalization is coupled.
- Numerical decisions: Exact binary64 field copies.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh record per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.copy

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`copy` forwards a quaternion to `src/internal/rotation/quaternion.ts#copy`, returning a fresh record holding the four components. It owns quaternion copying in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One fresh copy is requested; four reads/writes.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Source components are copied independently of extra source members.
- Numerical decisions: Exact binary64 copies.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh record per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.dot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`dot` forwards two quaternions to `src/internal/rotation/quaternion.ts#dot`, returning the four-component dot product. It owns quaternion dot arithmetic in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scalar dot product is requested; four products and three sums.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Corresponding components couple into one scalar; equals half-angle cosine for unit inputs.
- Numerical decisions: Binary64 dot arithmetic in `quaternion.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.multiply

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`multiply` forwards two quaternions to `src/internal/rotation/quaternion.ts#multiply`, returning the fresh Hamilton product with the right operand acting first. It owns quaternion multiplication in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One quaternion product is requested; sixteen products combined into four sums.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: All components share the Hamilton formula with right-first action; unit inputs stay unit to rounding.
- Numerical decisions: Binary64 Hamilton arithmetic in `quaternion.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh record per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.normalize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`normalize` forwards a quaternion to `src/internal/rotation/quaternion.ts#normalize`, returning a unit copy or identity for all-zero, scaling extreme magnitudes first. It owns quaternion normalization in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One normalized quaternion is requested; norm/scaling with extreme-magnitude handling.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Zero detection, norm and scaling are coupled; all-zero returns identity while nonfinite components may propagate as documented.
- Numerical decisions: Binary64 scaled norm in `quaternion.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh record per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.inverse

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`inverse` forwards a quaternion to `src/internal/rotation/quaternion.ts#inverse`, returning the normalized conjugate (reverse rotation for unit input, identity for zero). It owns quaternion inversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One inverse quaternion is requested; conjugate plus normalization.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Conjugation and normalization are coupled; zero yields identity.
- Numerical decisions: Binary64 conjugate/norm in `quaternion.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh record per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.prepareAxisAngle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareAxisAngle` forwards an axis to `src/internal/rotation/quaternion.ts#prepareAxisAngle`, snapshotting the axis and returning a degree-to-quaternion reader; zero axis yields identity. It owns reusable axis-angle conversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable reader is requested; axis snapshotted once and each angle evaluates half-angle trig/scaling.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Snapshot axis and half-angle trig terms couple per sample; later axis edits do not affect the reader.
- Numerical decisions: Binary64 normalization/trig in `quaternion.ts`; zero axis yields identity.
- Approximation: No approximation beyond binary64 trig/arithmetic.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader owns the snapshot axis and reuses it across angle calls; no global or input-attached cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.rotateVector

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`rotateVector` forwards a unit quaternion and vector to `src/internal/rotation/quaternion.ts#rotateVector`, returning a fresh rotated vector with the direct path retained and overflow recovery available. It owns quaternion vector rotation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One rotated vector is requested; quaternion sandwich evaluation.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Quaternion and vector components are coupled in `q v q^-1`; the recovery path handles overflow separately.
- Numerical decisions: Binary64 direct formula with recovery in `quaternion.ts`.
- Approximation: No approximation beyond binary64; direct and recovered paths share arithmetic and IEEE behavior as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.rotateVectorInto

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`rotateVectorInto` forwards quaternion, vector and caller record to `src/internal/rotation/quaternion.ts#rotateVectorInto`, writing the rotated result into `out` and returning it, with an allocation-free direct path. It owns targeted quaternion rotation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only writing the rotated vector into the caller record is requested; reads all inputs before writing.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Quaternion/vector coupling shares `rotateVector` arithmetic; aliasing `out===v` is supported after reading inputs.
- Numerical decisions: Binary64 rotation arithmetic in `quaternion.ts`; recovery may use temporaries.
- Approximation: No approximation beyond binary64; results are `Object.is`-equal to `rotateVector` on the original inputs.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; writes only the caller record, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.rotateVectorY

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`rotateVectorY` forwards quaternion and vector to `src/internal/rotation/quaternion.ts#rotateVectorY`, returning only the rotated Y coordinate. It owns Y-only rotation evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only one Y scalar is requested; evaluates only terms contributing to Y.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Quaternion and vector terms contributing to Y are coupled in the restricted formula.
- Numerical decisions: Binary64 arithmetic in `quaternion.ts`.
- Approximation: No approximation beyond binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.prepareSlerp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareSlerp` forwards two unit quaternions to `src/internal/rotation/quaternion.ts#prepareSlerp`, returning a reader using normalized linear interpolation near coincidence and slerp otherwise. It owns reusable slerp preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable interpolation reader is requested; endpoints snapshotted once, each ratio read interpolates.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Endpoint dot selects direct/slerp and near-coincident normalized lerp; ratios outside `[0,1]` extrapolate while near-coincident ratios stay unit-normalized.
- Numerical decisions: Binary64 slerp/trig or normalized linear blend in `quaternion.ts`.
- Approximation: Near-coincident branch replaces slerp by the normalized chord as explicitly documented; output is unit to rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots endpoints once and reuses them across ratio calls; no global or input-attached cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.prepareArc

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareArc` forwards two unit quaternions to `src/internal/rotation/quaternion.ts#prepareArc`, returning a reader that stays on the spherical arc at one angular speed for shorter-arc interpolation. It owns shorter-arc spherical interpolation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable arc reader is requested; endpoints snapshotted and angle evaluated once.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Endpoint orientations/angle and ratio are coupled; identical-orientation endpoints return the first and ratios outside `[0,1]` extrapolate.
- Numerical decisions: Binary64 trig/normalization in `quaternion.ts`.
- Approximation: Stays on the spherical arc rather than chord normalization; no additional approximation beyond binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots endpoints and reuses arc parameters across calls; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.angle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`angle` forwards two unit quaternions to `src/internal/rotation/quaternion.ts#angle`, returning the shortest angle in radians in `[0,pi]`. It owns quaternion separation measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the shortest angle is requested; dot/atan2 evaluation once.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Sign-normalized dot couples hemisphere choice so negating either quaternion leaves the angle unchanged.
- Numerical decisions: Binary64 atan2 in `quaternion.ts`.
- Approximation: Uses the atan2/clamped formulation; no approximation beyond binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.angleAfterNormalize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`angleAfterNormalize` forwards two quaternions to `src/internal/rotation/quaternion.ts#angleAfterNormalize`, normalizing the first then computing the shortest angle. It owns normalized quaternion separation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One shortest angle is requested; one normalization plus angle calculation.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: First-quaternion normalization is coupled before the angle evaluation, retaining separate rounding and zero/nonfinite behavior as documented.
- Numerical decisions: Binary64 normalization/atan2 in `quaternion.ts`.
- Approximation: No additional approximation beyond the declared two-step computation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.conjugateAxisAngle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`conjugateAxisAngle` forwards a basis quaternion and axis-angle vector to `src/internal/rotation/conjugateAxisAngle.ts#conjugateAxisAngle`, mapping it into world-aligned space (`B r`) without trig. It owns Lie-algebra frame conjugation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One conjugated vector is requested; quaternion/vector arithmetic without trigonometric calls.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Basis rotation and axis-angle vector are coupled through the adjoint conjugation formula.
- Numerical decisions: Binary64 quaternion-vector algebra in `conjugateAxisAngle.ts`.
- Approximation: No approximation beyond binary64 arithmetic.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.unconjugateAxisAngle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`unconjugateAxisAngle` forwards a basis quaternion and vector to `src/internal/rotation/unconjugateAxisAngle.ts#unconjugateAxisAngle`, mapping world-aligned axis-angle into bone-aligned space (`B^T r`) without trig. It owns inverse Lie-algebra conjugation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One inverse-conjugated vector is requested; quaternion conjugate/vector arithmetic without trig.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Inverse basis rotation and vector are coupled by the transpose adjoint formula.
- Numerical decisions: Binary64 quaternion-vector algebra in `unconjugateAxisAngle.ts`.
- Approximation: No approximation beyond binary64 arithmetic.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.fromAxisAngleVector

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`fromAxisAngleVector` forwards axis-angle vector `r` to `src/internal/rotation/fromAxisAngleVector.ts#fromAxisAngleVector`, returning a unit quaternion through the exponential map with a degree-2 even Taylor polynomial near zero. It owns axis-angle exponential mapping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One unit quaternion is requested; norm/angle and sin/cos or near-zero polynomial evaluation.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Vector norm couples to sin/cos scaling, switching to the polynomial branch when `0.25*||r||^2 <= 1e-5`.
- Numerical decisions: Binary64 exponential-map arithmetic in `fromAxisAngleVector.ts`.
- Approximation: The near-zero polynomial truncation error is bounded (`<= 1.39e-18 < Number.EPSILON`) by the source; no other approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh record per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.averageRotationsChordal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`averageRotationsChordal` forwards rotations and optional weights to `src/internal/rotation/averageRotationsChordal.ts#averageRotationsChordal`, returning the weighted chordal L2 mean on SO(3) via 3x3 SVD projection or null. It owns chordal rotation averaging in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One mean quaternion or null is requested; sums weighted rotation matrices and projects through 3x3 SVD.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Weights, rotation matrices and proper-rotation SVD projection are coupled; nonpositive total weight or singular/ambiguous projection returns null.
- Numerical decisions: Binary64 matrix sums and SVD projection in `averageRotationsChordal.ts`.
- Approximation: The mean is the defined chordal L2 projection; null reports singular, ambiguous or unusable input rather than fabricating a rotation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh quaternion or null per call, no cache.
- satisfied: true
