---
name: types
description: Decides which motion and rig types, union variants and fields the contract language may contain.
---

# Types

A type that describes a motion, a rig or the result of compiling them names only what the engine works on: joint hierarchies with limits and masses, frames, constraints with priorities and tolerances, contacts and attachments that begin and end, paths, time and dependencies. The engine knows no action, body part or human, so a new motion or body needs no new type.

Express an action, body part or body as a value, such as a parameter, a path or the identifier of a joint that the rig declares, never as a type, union variant, field or string literal. One list of names here becomes a branch in every package below. Only the input of a figure generator may use anatomical names, and the figure it generates uses the rig types of every other body. When a law that the picture needs reads more than the rig states, add a value that any body can state, such as a mass, a limit or a site.

## Test a type

Write declarations with each new or changed type before any compiler code reads it. A type passes when all of these hold:

1. Two different actions, and two bodies with different joint hierarchies, use it with only the values changed.
2. Its documentation defines it without naming an action, body part or body.
3. Every combination it admits with other types has one meaning.

When a type fails the first or second test, declare the capability its cases share. For example, replace a type for a hand closing a button with an attachment between two declared sites that begins at a declared instant. When it fails the third, narrow it until the meaningless combination cannot be written.
