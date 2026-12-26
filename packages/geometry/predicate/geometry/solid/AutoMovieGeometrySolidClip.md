# src/geometry/solid/AutoMovieGeometrySolidClip.ts#AutoMovieGeometrySolidClip.IJoin.rail

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`rail` (src/geometry/solid/AutoMovieGeometrySolidClip.ts:137) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `rail` (src/geometry/solid/AutoMovieGeometrySolidClip.ts:137) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `rail` (src/geometry/solid/AutoMovieGeometrySolidClip.ts:137) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidClip.ts#AutoMovieGeometrySolidClip.rail

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`rail`, `solidClipRail`, `solidClipSeam`, `solidSurfacePoint`, `solidMeshWrite*`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `rail` (src/geometry/solid/AutoMovieGeometrySolidClip.ts:83) is decided solely by the supplied body, join callback, columns, face index map and count.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`rail`, `solidClipRail`, `solidClipSeam`, `solidSurfacePoint`, `solidMeshWrite*`, `hypotBinary64`) was read in full. Method: bisection of face-crossing parameters across column intervals (`SOLID_CLIP_BISECTIONS = 40`, early bracket exit at `1e-6` of a column, world crossing slack `SOLID_CLIP_CROSSING = 1e-2` mm and shared-seam sagitta test `solidClipSeam`), staging all vertices before writing to the body mesh. Missing adjacent samples or unresolved gaps return explicit geometry refusal findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidClip.test.ts` across curved beam-post fixtures, multi-face seam crossings, scaled rotated charts (`0.5`, `4`) and refusal cases for missing crossing samples and separated ends without a shared seam.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidClip.ts#AutoMovieGeometrySolidClip.trim

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`trim`, `solidClipTrim`, `solidClipClip`, `solidClipClipPair`, `nearestCycle`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `trim` (src/geometry/solid/AutoMovieGeometrySolidClip.ts:104) is decided solely by the supplied body faces, rail points, blend face index and cycle kind.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`trim`, `solidClipTrim`, `solidClipClip`, `solidClipClipPair`, `nearestCycle`, `refuseGeometry`) was read in full. Method: Weiler-Atherton boundary clipping (SIGGRAPH 1977) splitting host cycles at crossing vertices snapped within relative chart tolerance `SOLID_CLIP_SNAP = 1e-12` and selecting the kept arc via `SOLID_CLIP_SIDE = 0.25` unit-world-speed side probes. Orphan runs not belonging to a single face or unpaired cross-band runs return explicit geometry refusal findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidClip.test.ts` across single-face holes, multi-face seam crossings, exact chart snapping, scaled rotated charts (`0.5`, `4`) and refusal on runs lying on no single face.

- satisfied: true
