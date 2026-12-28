---
name: types
description: Decides which motion and rig types, union variants and fields the contract language may contain.
---

# Types

Limit motion, rig and compilation result types to joint hierarchies with limits and masses, frames, constraints with priorities and tolerances, contacts and attachments with start and end times, paths, time and dependencies. A new motion or body needs no new type.

Express actions, body parts and bodies as values, such as parameters, paths or declared joint identifiers. Never encode them as types, union variants, fields or string literals. A list of names here forces branches in downstream packages.

Only figure generator inputs may use anatomical names. Generated figures use the same rig types as every other body. Keep generated results, body measures and shared model product registries free of generator-specific product unions and anatomical field names. If the picture requires a law that needs more rig data, add a value any body can supply, such as a mass, limit or site.

## Test a type

Write declarations with each new or changed type before any compiler code reads it. Require all three conditions.

1. Two different actions, and two bodies with different joint hierarchies, use it with only the values changed.
2. Its documentation defines it without naming an action, body part or body.
3. Every combination it admits with other types has one meaning.

When a type fails the first or second test, declare the capability its cases share. For example, replace a type for a hand closing a button with an attachment between two declared sites that begins at a declared instant. When it fails the third, narrow it until the meaningless combination cannot be written.
