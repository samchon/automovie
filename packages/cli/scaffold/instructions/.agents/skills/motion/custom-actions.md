# Write an action

Write an action only when no installed action and no combination of them expresses the beat.

## What the source may hold

<!-- @reference Published @automovie/motions package guide and action design skill. -->

Read the motion guide at `node_modules/@automovie/motions/AGENTS.md` in the production's resolved installation. Declare goals, contacts, constraints, freedoms, clocks and effects in primitives. Compose primitives into a template for the action.

Use simple arithmetic to express an authored choice, such as mirroring a declared offset with `-offset`. Leave reach, inverse kinematics, physical response, retiming, checks and reuse to the compiler. Never hide those decisions in helpers or callbacks.

## Order of work

<!-- @reference Published @automovie/motions package guide, action design and verification skills. -->

1. Describe the beat's outcome in terms an observer can check, from the screenplay and the studied performance.
2. Search the [installed declarations](../development/sdk.md) for a primitive that states each goal, contact and effect of that outcome.
3. Check each primitive's meaning, units, frames and contact ownership against the beat. Declare only the missing outcomes.
4. Check the template's ordering, overlaps and handoffs. Compile the composition through the installed SDK outside the declaration.
5. Place the files under the [source layout](../development/source-layout.md#laws-interactions-and-consequences).
6. Vary a target or a starting pose and verify the resulting contacts and timing against the intended performance.
7. [Test](../development/testing.md#motion-checks) the action. Then play it in the beat as an installed action and [watch the passage](playback.md#watch-the-passage).

Request only the [results the beat needs](../optimization/work.md). The compiler decides what to prepare and reuse.

## Missing capability

<!-- @reference Published @automovie/motions package guide, When a capability is missing. -->

Send the package owner the smallest case with its findings, and leave the installed package unchanged:

| Failure | Case to send |
| --- | --- |
| A supported action fails on valid inputs | The smallest passage that fails |
| No declaration the compiler accepts can state the outcome | The smallest declaration that fails |

Never compute the missing result in production source.
