# src/motion/AutoMovieEngineMotionJet.ts#AutoMovieEngineMotionJet.IProps

## @evidence contracts/development/common.md#meaningful-documentation

The fields give the rest geometry, phase shares, passive drag, loaded mass, initial thrust direction in world space and a run on the film clock. The preparation admits geometry, count, shares and a nonzero direction.

## @evidence contracts/development/design.md#principled-representation

The constant pulse inputs are separate from the optional reversal index passed to `prepare`. One direction fixes the initial thrust and the body attitude for the whole run. The curved speed on a signed reversal follows from the same geometry and drag inputs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The straight squid and jellyfish callers share these physical inputs. A squid can add a reversal without introducing duplicate geometry, drag or placement fields.

# src/motion/AutoMovieEngineMotionJet.ts#AutoMovieEngineMotionJet.IPlan

## @evidence contracts/development/common.md#meaningful-documentation

`stride` reports the initial settled pulse's distance in metres. `closing` and `turns` read the deformation and cycle progress by film second, independently of whether a later pulse reverses thrust.

## @evidence contracts/development/design.md#principled-representation

The prepared frame reader carries the actual later positions and rates even when a reversal makes their distances differ from `stride`. The existing plan contract owns its start, end, frame reader and events.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The plan exposes the film frame and two animation channels alongside the settled stride reference. It keeps the scalar integration constants and each reversed pulse's prepared state private.

# src/motion/AutoMovieEngineMotionJet.ts#AutoMovieEngineMotionJet.RefusalKind

## @evidence contracts/development/common.md#meaningful-documentation

The refusal categories group invalid physical size or count, overlapping phase shares, nonpositive drag and an invalid reversal index. Each returned refusal names the affected axis and a correction.

# src/motion/AutoMovieEngineMotionJet.ts#AutoMovieEngineMotionJet.prepare

## @evidence contracts/development/common.md#meaningful-documentation

The declaration gives physical inputs, film-clock phase events, the initial settled inlet and the optional zero-based reversal. It says what happens to attitude, thrust and velocity at the reversal and names the refusal for a pulse outside the admissible sequence.

## @evidence contracts/development/implementation.md#principled-implementation

The settled pulse balances constant momentum flux during contraction against quadratic drag, following the reduced balance cited beside the code. Reversing the nozzle changes the sign of thrust along the same line. In the new thrust frame the incoming speed is negative, so integrating `dv/dt = a + k v²` gives the tangent braking leg up to zero. At zero, the original hyperbolic powered leg resumes from rest, and the existing exact drag coast preserves the powered endpoint's sign. The next pulse starts with the preceding coast's position and velocity. The body frame remains aligned with the initial direction throughout.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation computes the pulse constants and authored cue times once. The straight prefix retains its constant-stride computation. The optional suffix prepares one signed initial state, power reader and drag-coast reader per pulse and one held endpoint. The prepared segment search selects its pulse by film time, then a closed-form sample reads only that phase without integration, mutation or dependence on earlier reads.
