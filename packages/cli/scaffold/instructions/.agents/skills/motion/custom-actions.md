# Write an action

Write a custom action only when no combination of installed actions expresses the beat. Declare paths, cycles, constraints or base motions with overlaid targets first, leaving to solving only what they cannot show.

## What the source may hold

<!-- @reference Published @automovie/motions package guide and action design skill. -->

Read `node_modules/@automovie/motions/AGENTS.md` first. Declare goals, contacts, paths, cycles, constraints and dependencies in primitives. A template may compose declarations from primitives and other templates. Join actions at their named moments. Keep calculations and algorithms out of the entire motion declaration, including helpers.

## Order of work

<!-- @reference Published @automovie/motions package guide, action design and verification skills. -->

1. State the beat's observable outcome from the screenplay and performance study.
2. Search the [installed SDK](../development/sdk.md) for templates and primitives that cover the beat. Check units, frames and contact ownership. Declare only the missing outcomes in new primitives.
3. Verify template ordering, overlaps and handoffs, compiling outside the declaration.
4. Place files under [source layout](../development/source-layout.md#laws-interactions-and-consequences).
5. Vary body, target and starting pose to check contacts and timing against studied performance.
6. [Test](../development/testing.md#motion-checks) the action, then verify it in [passage review](playback.md#passage-review).

## Missing capability

<!-- @reference Published @automovie/motions package guide, When a capability is missing. -->

Leave installed packages unchanged. Report valid-input failures with the smallest failing passage, or missing general capabilities with the declarations the motion guide asks for, to the package owner.
