# Declarations

Declare only what the picture or an intended use requires. State the dimensions, parts, connections, joints, materials, mass inputs, sites, seams, frames, placement relations and clearances the author controls.

In this package and in productions, keep every public builder independent of any one preset. Return only declarations, including when an input fails a check.

## What belongs here

Publish reusable capabilities. Compose finished content in the production. For ornament, declare only geometry such as profiles, sweeps and Boolean operations.

| Owner | Responsibility |
| --- | --- |
| Motions | Actions and timing |
| Human | Human figures |
| Place declaration package | Places, openings and routes |
| Interface | Authoring types and shared data contracts |
| Compiler and engines | Deriving geometry, placement, fit, mass and physics, checking results and optimizing calculations |

### Things and places

Choose by the shot's use, regardless of size. Declare a thing when it moves as one body with joints and a pose. Declare a place when its contents stay distinct among floors, routes and openings.

If a subject serves both roles, give each its own declaration and type.

## Recognize a bypass

Trace builders and presets through aliases, helpers, callbacks and data tables. Use builders to name parts, choose variants and connect [public declarations](files.md#primitive-and-template-bodies). Declare relations between inputs, such as two equal panels each taking half the total width. Leave evaluation to the compiler.

Reject any local domain algorithm, including a single expression that determines geometry, placement, fit, mass, center of mass, support or clearance. Remove the entire workaround and declare the relation it tried to solve.

Keep solved placements, overlap depths, verdicts, numerical tolerances, singularity offsets, heuristics, fallbacks and stores out of declarations.

Fix mesh errors and engine defects at their owner. Never repair or distort an input to conceal a defect.

State each fact once. Use either a frame or a relation to place a piece.

## Faulty values

Pass each input unchanged to the compiler for checking against its limits. Let the compiler return the usable result with the finding and nearest valid value. Leave strict refusal to the caller at admission.

- Never throw for an authored value or hide a fault by moving, replacing or dropping a piece.
- Omit only what a missing or invalid input makes impossible. Identify the input in the finding.
- Require the compiler to produce no members of a group with an invalid count. Never round or raise the count.

## No motion

Declare rest frames, axes, limits, couplings and fixed paths within a thing, such as a curtain rail. Leave out the driving mechanism, action names, timing, playback functions and sampled poses.

Declare a route traveled by the whole thing in its place.

## Replace a declaration

Prefer a clearer contract even if a public name or signature changes. Preserve each use or explain its retirement.

Identify the original revision, any uncommitted changes affecting it, public calls, inputs and seed for the [public comparison](../verification/comparison.md).

Replace the original, migrate every production caller and update the documentation in the same change. Leave no alias, second entry or adapter. Migrate test callers and fixtures in the root workflow's test-writing step. Require the comparison to pass in full verification.

## Missing capabilities

Request the missing public operation from its owner immediately. For a missing law, involve the compiler and engine owners. Never request a feature, type or option specific to one model.

1. Name the blocked builder and caller. Describe the required inputs, units, frames, relation, expected result and findings without naming a family, body part or action in the law.
2. Attach the declaration and an unrelated family's declaration that needs the same law. If no second example exists, generalize the description.
3. Keep the intended declaration and continue independent work. Let the compiler build the nearest form and report what it misses. Never supply a local solution or a provisional value for a missing law or coefficient.
4. As soon as the API exists, return to the affected families. Migrate their source and every affected production caller to the public declaration the compiler evaluates. Remove any workaround. Migrate test callers and fixtures in the test-writing step.

In verification, require the original compositions to meet their promises and a third family written after the change to compile from its declaration alone. Reject a request, an unused API or a revised evidence statement as proof.
