# Write an action

Write a custom action only when no combination of installed actions expresses the beat.

## What the source may hold

Follow `node_modules/@automovie/motions/AGENTS.md` under [installed declarations](../development/sdk.md#declarations) for primitive and template design, composition, helpers and verification.

Write only authored poses, targets, cues and attachments. Use the installed declarations to express relationships. Never compute a stride, phase, interpolated target, joint solution or physical law in an action or helper. If the engine lacks a required operation, [report it](#missing-capability).

## Order of work

1. State the beat's observable outcome from the screenplay and performance study. Specify the arrival pose, authored timing, moving anchor, hold interval and release where applicable.
2. Search the [installed SDK](../development/sdk.md) for templates and primitives that cover the beat. Check units, frames and attachment ownership. Keep the incoming root for a gesture that writes only joint channels. Declare only the missing outcomes in new primitives.
3. Place files under [source layout](../development/source-layout.md#laws-interactions-and-consequences) and integrate all scene and catalog uses.
4. Write [motion tests](../development/testing.md#motion-checks) varying body, target and starting pose. Cover order, overlaps, handoffs, contacts and timing against studied performance.
5. During verification, compile outside the declaration and inspect the result in [passage review](playback.md#passage-review).

## Missing capability

For an [SDK repair](../development/sdk.md#sdk-repairs), isolate the smallest failing passage or supply the declarations the motion guide requires for a missing capability.
