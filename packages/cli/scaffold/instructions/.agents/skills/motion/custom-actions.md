# Write an action

<!-- @reference Published @automovie/motions package guide, action design and verification skills. -->

Write an action only when no installed action and no combination of them expresses the beat. Read the motion guide at `node_modules/@automovie/motions/AGENTS.md` first.

1. Describe the outcome in terms an observer can check, from the screenplay and the studied performance.
2. Search the [installed declarations](../development/sdk.md) for a primitive that states each goal, contact and effect, and declare only what is missing.
3. Combine the primitives into a template. A template only declares goals, contacts, constraints, freedoms, clocks and effects. The compiler does every calculation.
4. Place the files under the [source layout](../development/source-layout.md#laws-interactions-and-consequences) and [test](../development/testing.md#motion-checks) the action with other bodies, targets and starting poses.
5. Play it in the beat under [passage review](playback.md#passage-review).

## Missing capability

<!-- @reference Published @automovie/motions package guide, When a capability is missing. -->

Leave the installed package unchanged. When a supported action fails on valid inputs, send its owner the smallest passage that fails. When no declaration can state the outcome, send the general capability and the declarations the motion guide asks for.
