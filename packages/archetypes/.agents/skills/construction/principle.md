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

Choose by the shot's use, regardless of size. A thing moves as one body with joints and a pose. A place keeps its contents distinct among floors, routes and openings.

If a subject serves both roles, give each its own declaration and type. A railway carriage can move as a vehicle and contain compartments as a place.

## Recognize a bypass

Trace builders and presets through helpers, callbacks and data tables. Declare relations between inputs, such as two equal panels each taking half the total width. Leave evaluation to the compiler.

Reject any local domain algorithm, including a single expression that determines geometry, placement, fit, mass, center of mass, support or clearance. Remove the entire workaround and declare the relation it tried to solve.

Keep solved placements, overlap depths, verdicts, numerical tolerances, singularity offsets, heuristics, fallbacks and stores out of declarations.

Fix mesh errors and engine defects at their owner. Never repair or distort an input to conceal a defect.

State each fact once. Use either a frame or a relation to place a piece.

## Faulty values

Pass each input unchanged to the compiler for checking against its limits. Let the compiler return the usable result with the finding and nearest valid value. Leave strict refusal to the caller at admission.

- Never throw for an authored value or hide a fault by moving, replacing or dropping a piece.
- Omit only what a missing or invalid input makes impossible. Identify the input in the finding.
- An invalid count must produce no members of that group. Never round or raise the count.

## No motion

Declare rest frames, axes, limits, couplings and fixed paths within a thing, such as a curtain rail. Leave out the driving mechanism, action names, timing, playback functions and sampled poses.

A route traveled by the whole thing belongs to its place.

## Replace a declaration

Prefer a clearer contract even if a public name or signature changes. Preserve each use or explain its retirement.

Keep the original until the replacement passes a [public comparison](../verification/comparison.md).

Then remove the original and switch all callers, tests and pages together. Leave no alias, second entry or adapter.

## Missing capabilities

Report a missing law to the compiler owner. Request a general capability, never a feature, type or option specific to one model.

1. Describe the inputs without naming a family, body part or action.
2. Attach the declaration and an unrelated family's declaration that needs the same law. If no second example exists, generalize the description.
3. Accept the law only when a third family written afterward compiles from its declaration alone.

Until then, keep the intended declaration. Let the compiler build the nearest form and report what it misses. Never supply a local solution or a provisional value for a missing law or coefficient.
