# Declarations

Declare only what the picture or intended use requires.

In this package and in productions, keep every public builder independent of any single scene instance. Return only declarations, including when an input fails a check.

## What belongs here

Publish reusable declarations here and compose finished content in productions. For ornament, declare only geometry.

| Owner | Responsibility |
| --- | --- |
| Motions | Actions and timing |
| Human | Human figures |
| Place declaration package | Places, openings and routes |
| Interface | Authoring types and shared data contracts |
| Compiler and engines | Deriving geometry, placement, fit, mass and physics, checking results and optimizing calculations |

### Things and places

Classify by use in the shot, regardless of size. Declare a thing when it moves as one body with joints and a pose. Declare a place when its contents stay distinct among floors, routes and openings.

When a subject serves both roles, give each role its own declaration and type.

## Recognize a bypass

Trace primitives, templates and helpers through aliases, callbacks and tables. Use builders only to name parts, choose variants, connect [public declarations](files.md#primitive-and-template-bodies) and declare symbolic relations between inputs. Leave evaluation to the compiler.

Reject any local domain algorithm, including a single expression that determines geometry, placement, fit, mass, center of mass, support or clearance, as well as solved placements, overlap depths, verdicts, numerical tolerances, singularity offsets, heuristics, fallbacks and stores. Remove any workaround and declare the relation it tried to solve.

Fix mesh and engine defects at their owner. Never distort an input to conceal a defect.

State each fact once. Place a piece by either a frame or a relation, never both.

## Faulty values

Pass each input unchanged to the compiler for limit checks so it returns the buildable result with findings and nearest valid values, omitting only what an invalid or missing input makes impossible and identifying that input in the finding. Leave strict refusal to the caller at admission.

- Never throw for an authored value or conceal a fault by moving, replacing or dropping a piece.
- Never round or raise an invalid group count; require the compiler to build no members of that group.

## No motion

Declare rest frames, axes, limits, couplings and fixed internal paths. Omit driving mechanisms, action names, timing, playback functions and sampled poses.

Declare any route traveled by the whole thing in its place.

## Replace a declaration

Prefer a clearer contract even when a public name or signature changes. Preserve each use or record its retirement.

Record the original inputs, seed and public calls for the [public comparison](../verification/comparison.md).

Replace the original, migrate every production caller and update documentation in the same change without leaving aliases, parallel entries or adapters. Migrate test callers and fixtures in the test-writing step and require the comparison to pass during verification.

## Missing capabilities

Request any missing public operation from its owner immediately, involving the compiler and engine owners for a missing law. Never request a feature, type or option specific to one subject.

1. Name the blocked builder and caller, and specify required inputs, units, frames, relation, expected result and findings without naming a subject, body part or action in the law.
2. Supply the declaration and an unrelated template needing the same law. Generalize the description if no second example exists.
3. Keep the intended declaration without local solutions or provisional values, and continue independent work while the compiler builds the nearest form and reports what it misses.
4. Once the API exists, migrate affected builders and production callers to the public declaration and remove any workaround. Migrate test callers and fixtures in the test-writing step.

During verification, require the original compositions to meet their promises and a third template written afterward to compile from its declaration alone. Never treat a request, an unused API or a revised evidence statement as proof.
