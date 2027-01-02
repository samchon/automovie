# src/geometry/sweep/IAutoMovieSweepOrientation.ts#IAutoMovieSweepOrientation.update

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMovieSweepOrientation.update` is the reusable section-plane compiler's relative-turn recomputation contract; implementations live in `src/internal/sweep-form` (see builders). After the spine transport and station rotation buffers are written, it recomputes station-relative turns from those writable arrays. It owns reusable sweep orientation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests recomputation of relative turns after pose buffer edits; work follows station count and updated inputs, not a geometry rebuild.
- Shape construction: Inapplicable; orientation inputs (packed quaternions and given flags) are compiled into station frames rather than a surface mesh.
- Spatial queries: Inapplicable; station-indexed frame evaluation.
- Coupling: `rotations` slots selected by `given` flags and the current spine transport are coupled into relative turns; callers must update before querying.
- Numerical decisions: Packed absolute quaternions/scalars are read from writable arrays and relative turns recomputed in deterministic binary64.
- Approximation: Orientation compilation follows the implementation's quaternion/rotation composition; no additional approximation documented by the interface.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The orientation object is explicitly reusable: pose updates write the exposed `rotations`/`given` buffers and call `update` rather than rebuilding; state is attached to the caller-owned prepared object, not a global cache.
- satisfied: true

# src/geometry/sweep/IAutoMovieSweepOrientation.ts#IAutoMovieSweepOrientation.frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMovieSweepOrientation.frame` is the packed-frame query contract for the compiled orientation; it writes metre origin, unit first axis, unit second axis and unit normal into the caller's array from `at` for chord parameter `u`. It owns reusable sweep frame reads in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Twelve scalars (origin, two axes, normal) are requested at clamped `u`; output writes into the supplied array without allocation.
- Shape construction: Inapplicable; frame values are read from the compiled orientation rather than generating geometry.
- Spatial queries: Inapplicable; parameter-indexed station/chord lookup and interpolation/composition.
- Coupling: `u` normalization, station rotation selection and spine transport frame combine to produce the packed frame.
- Numerical decisions: Binary64 quaternion/rotation evaluation and interpolation with output written at scalar offset `at`.
- Approximation: Frame values follow the compiled station orientation law; output buffer ownership avoids hidden allocation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses the compiled orientation retained on the object and writes into the caller's buffer; pose edits require `update` before queries, and no cache is shared globally.
- satisfied: true
