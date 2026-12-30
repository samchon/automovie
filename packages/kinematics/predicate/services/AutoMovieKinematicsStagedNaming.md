# src/services/AutoMovieKinematicsStagedNaming.ts#AutoMovieKinematicsStagedNaming.bodies

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Formats a compiled staged motion sample (`IAutoMovieFilmView.IStaged`) into a name-keyed dictionary of body link world transforms, coordinate values, and loose-point bounding boxes (or `null` for absent bodies) via `src/internal/staged-motion/nameStagedBodies.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates link frame extraction to `linkFrame`. Verified across prototype-safe property names (`"__proto__"`, `"constructor"`), absent bodies, joint-only loose omission, multi-link rigs, and empty/non-empty loose boxes in `src/services/AutoMovieKinematicsStagedNaming.test.ts` and `src/internal/staged-motion/nameStagedBodies.test.ts` (previously passed `21/21`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `null` immediately for `absent` bodies without reading links, coordinates, or loose points (`absentRigReads === 0`), skips `loose` parts of type `"joints"` without reading `state.loose[i]` (`jointLooseReads === 0`), and returns a zero box immediately for loose parts with `points.length < 3` (`AutoMovieKinematicsStagedNaming.test.ts` and `nameStagedBodies.test.ts`, previously passed `21/21`).
- Direct calculation: reviewed and applied. Reads precomputed flat `Float64Array`/`Float32Array` buffers from `sample` directly into named records and axis-aligned min/max bounds in one linear pass with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `bodies`.
- Decomposition: reviewed and applied. Processes each body, link, coordinate, and loose part independently from the already-sampled frame.
- Bounds: reviewed and applied. Exact min/max bounding box over loose point coordinates.
- Simplification: reviewed and applied. `src/internal/staged-motion/nameStagedBodies.ts` populates `result`, `links`, and `loose` directly in plain `for` loops via prototype-safe `setName` (avoiding three levels of `Object.fromEntries` tuple-array allocation and preserving `"__proto__"` as an own enumerable property), and `enclose` tracks `min`/`max` coordinates directly without boxed axis arrays (previously checked `21/21`).
- Approximation: reviewed and not applicable. Exact data reformatting and exact min/max enclosure.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads directly from the already-evaluated `sample` in plain loops reusing `linkFrame` with no global caches or `WeakMap`, requiring zero preparation and zero playback solves; `src/services/AutoMovieKinematicsStagedNaming.test.ts` and `src/internal/staged-motion/nameStagedBodies.test.ts` verify `absentRigReads === 0`, `jointLooseReads === 0`, prototype-safe own properties, and edit/restore parity (previously passed `21/21`).

- satisfied: true
