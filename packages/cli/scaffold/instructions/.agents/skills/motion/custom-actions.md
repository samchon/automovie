# Write an action

Write an action only when no installed action and no combination of them expresses the beat. Declare it first as a path, a cycle, a constraint or a base motion with the target laid on it, and leave to a solve only what these cannot show.

## What the source may hold

<!-- @reference Published @automovie/motions package guide and action design skill. -->

Read the motion guide at `node_modules/@automovie/motions/AGENTS.md` in the production's resolved installation. Declare goals, contacts, constraints, freedoms and instants in primitives. Compose primitives into a template for the action.

## Order of work

<!-- @reference Published @automovie/motions package guide, action design and verification skills. -->

1. Describe the beat's outcome in terms an observer can check, from the screenplay and the studied performance.
2. Search the [installed declarations](../development/sdk.md) for a primitive that states each goal, contact and constraint. Check its meaning, units, frames and contact ownership against the beat, and declare only the missing outcomes.
3. Check the template's ordering, overlaps and handoffs. Compile the composition outside the declaration.
4. Place the files under the [source layout](../development/source-layout.md#laws-interactions-and-consequences).
5. Vary the performer's body, the target and the starting pose, and compare contacts and timing with the intended performance.
6. [Test](../development/testing.md#motion-checks) the action. Then play it in the beat under [passage review](playback.md#passage-review).

## Missing capability

<!-- @reference Published @automovie/motions package guide, When a capability is missing. -->

Leave the installed package unchanged. When a supported action fails on valid inputs, send its owner the smallest passage that fails. When no declaration the compiler accepts can state the outcome, send the general capability and the declarations the motion guide asks for.
