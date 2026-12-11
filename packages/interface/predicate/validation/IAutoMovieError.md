# src/validation/IAutoMovieError.ts#IAutoMovieError

## @evidence contracts/development/common.md#meaningful-documentation

The union covers acting rhythm, archetype, camera, constraint, geometry, inspection, motion and route findings. Switching on `domain` exposes each producer's specific fields. The optional film address uses film seconds and world metres.

## @evidence contracts/development/design.md#principled-representation

Each variant supplies a literal domain and a finite set of kinds. Motion and archetype findings retain their authored feasible values. Inspection distinguishes recorded-camera and view-request errors while using the common repair fields.

## @evidence contracts/development/design.md#minimal-and-owned-surface

`IAutoMovieErrorBase` supplies common fields to the named producer contracts. The union serves heterogeneous receipts and overlays. Consumers that know their producer can use its narrower finding type directly.
