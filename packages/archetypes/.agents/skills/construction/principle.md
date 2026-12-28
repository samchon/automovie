# Declarations

Declare what the user controls, including dimensions, parts, connections, joints, materials, mass inputs, contact sites, seams, spaces, authored frames, placement relations and required clearances. The compiler derives the rest. These rules hold in this package and in a production, including for a declaration that fails a check.

- Every public function returns declarations only, anywhere in its call path, and works without any one preset.
- Declare only what the picture or a use of the thing needs: the joint, fixed path or contact site. Leave out the mechanism that drives it and every physical value that no use reads.

## What belongs here

Give general capability in this package. Finished content stays in productions. Of ornate decoration, only the geometry is in scope, such as profiles, sweeps and booleans.

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/motions` | Actions and their timing |
| `@automovie/human` | People |
| `@automovie/environments` | Primitives and templates of places, such as rooms, routes and ride tracks |
| `@automovie/interface` | The authoring types and shared data contracts |
| `@automovie/compiler` and its engine packages | Geometry, placement, fit, mass, physics, checks and optimization |

In shipped source, import only `@automovie/interface`. No product package depends on this one.

### Things and places

Tell a thing from a place by what a shot does with it, never by its size. A thing moves as one body with joints and a pose. The contents of a place keep separate identities among its floors, routes and openings. For a subject that is both, such as a railway carriage and its compartments, write two declarations and never one type.

## Recognize a bypass

Never write solver logic or work around a geometry, physics or compiler defect in a declaration or preset. No declaring function calculates a mass, support, clearance, fit or placement, repairs a mesh or distorts an input to hide an engine bug. Declare the dimension, relation, connection or constraint, and fix the defect in the package that owns it.

Judge a doubtful expression by what it decides. Declare arithmetic between authored dimensions as a relation, such as half the total width for each of two equal panels. Leave evaluation to the compiler. A formula for mass, center of mass, support or clearance belongs to the compiler even when it uses one operator.

Keep solved placements, overlap depths, verdicts, float tolerances, singularity offsets, heuristics, fallbacks and stores out of the entire declaration path, including shared helpers, callbacks and data tables. Delete a bypass whole and declare the relation it computed.

Pass each authored value, including a count, unchanged to the limit that checks it, and leave the finding and the nearest valid value to the compiler. A count raised or an angle clamped beforehand leaves nothing to report. State one fact once. Where a frame and a relation could both place a piece, give only one of them.

## No motion

Declare what the object or space permits: rest frames, axes, limits, coupling relations and the fixed path of a part within it, such as a curtain rail. A track or route that the whole thing travels on belongs to the place. Keep action names, timing, playback functions and sampled poses out.

## Missing capabilities

Never ask the compiler, an engine package or `@automovie/interface` for a feature, type or option made for one model, such as a solver for one hinge or a cut for one skirt. Report the law that the model lacks to the compiler owner as a general capability.

1. Specify its inputs without naming a family, body part or action.
2. Attach the declaration and a second one from an unrelated family that needs the same law. If none exists, generalize the description.
3. Accept the law only when a third family written afterward compiles from its declaration alone.

Until that law exists, keep the declaration as it should be. The compiler builds the nearest form and names what it misses. Never calculate the missing result in the declaration, even temporarily, or substitute a provisional value for a missing law or coefficient.
