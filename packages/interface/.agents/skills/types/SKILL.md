---
name: types
description: Decides which motion and rig types, union variants and fields the contract language may contain.
---

# Types

## What a type may name

Write authorable types as closed unions and parameters.

Apply this page to every type in `@automovie/interface` that describes a motion, a rig or the result of compiling them. Let such a type name only what the engine works on: joint hierarchies with limits and masses, frames, constraints with priorities and tolerances, contacts and attachments that begin and end, paths, time and dependencies. The engine knows no action, body part or human, so a new motion or body needs no new type. Express an action, body part or body as a value, such as a parameter, a path or the identifier of a joint that the rig declares, never as its own type, union variant or field.

Never list the names of actions or body parts in a string-literal union. Such a union fixes them in the language as separate types would.

The input of a figure generator may use anatomical names, such as a forearm length. Describe the figure it generates with the rig types that every other body uses.

## Test a type

Write declarations with each new or changed type before any compiler code reads it. Test a result or finding type on the answers to those declarations. A type passes when all of these hold:

1. Two different actions, and two bodies with different joint hierarchies, use it with only the values changed.
2. Its documentation defines it without naming an action, body part or body.
3. Every combination it admits with other types has one meaning.

When a type fails the first or second test, declare the capability its cases share. For example, replace a type for a hand closing a button with an attachment between two declared sites that begins at a declared instant. When it fails the third, narrow it until the meaningless combination cannot be written.
