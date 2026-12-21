# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.bearPerson

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Primitive `AutoMovieMotionHumanGroup.bearPerson` returns the `{ type: "bearPerson", props }` operand binding one participant role (`borne`, `bearer`, or `second`) to the shared partner ids, support-contact key and phase instants for the Motion compiler to couple.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns a plain tagged object literal `{ type: "bearPerson", props }` without inspecting bodies, computing load sharing, solving poses or caching state; all carry kinematics and coupling resolution belong to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"bearPerson, borne, bearing and reactToCue declare valid human action programs"` in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts` constructs `Group.bearPerson` directly and through `Group.borne` and `Group.bearing`, asserts the `"bearPerson"` operand type and optional `reach`/`back` fields, and compiles the resulting action programs through the public motion session.
