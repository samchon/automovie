# Write an action

Write an action only when no installed action and no combination of them expresses the beat.

## What the source may hold

<!-- @reference Published @automovie/motions package guide, The compiler computes all motion. AutoMovieMotionCompiler. -->

Every motion goes through the motion compiler and the primitives. A template, which is one action, only combines primitives. A primitive only declares goals, contacts, constraints, freedoms, clocks and effects. The compiler computes the motion from them.

Before writing, open the motion guide, `node_modules/@automovie/motions/AGENTS.md` in the production's resolved installation, and read its page "The compiler computes all motion". It lists what production source must leave to the compiler, such as a solver, inverse kinematics, a fit, retiming, a check or a cache. It also gives the test that finds such a calculation in a function or its helpers.

## Order of work

<!-- @reference Published @automovie/motions package guide, Action design and Verification. AutoMovieMotionCompiler.human and compile. -->

1. Describe the beat's outcome in terms an observer can check, from the screenplay and the studied performance.
2. Search the [installed declarations](../development/sdk.md) for a primitive that states each goal, contact and effect of that outcome.
3. Write each missing primitive under the guide's "Write a primitive".
4. Combine the primitives in a template under the guide's "Write a template", and compile it with `AutoMovieMotionCompiler`.
5. Place the files under the [source layout](../development/source-layout.md#laws-interactions-and-consequences).
6. Check the declarations under "Expose the work" in the guide's verification skill.
7. [Test](../development/testing.md#motion-checks) the action. Then play it in the beat as an installed action and [watch the passage](playback.md#watch-the-passage).

Decide which results to request and when to prepare them under [Choose the work](../optimization/work.md).

## Missing capability

<!-- @reference Published @automovie/motions package guide, When a capability is missing. -->

Send the package owner the smallest case with its findings, and leave the installed package unchanged:

| Failure | Case to send |
| --- | --- |
| A supported action fails on valid inputs | The smallest passage that fails |
| No declaration the compiler accepts can state the outcome | The smallest declaration that fails |

Never compute the missing result in production source.
