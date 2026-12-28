---
name: types
description: Defines interface ownership, naming, open registries and which motion, rig and compilation types may exist.
---

# Types

Limit motion, rig and compilation result types to joint hierarchies with limits and masses, frames, constraints with priorities and tolerances, contacts and attachments with start and end times, paths, time and dependencies. A new motion or body needs no new type.

Express actions, body parts and bodies as values, such as parameters, paths or declared joint identifiers. Never encode them as types, union variants, fields or string literals. A list of names here forces branches in downstream packages.

Only figure generator inputs may use anatomical names. Generated figures use the same rig types as every other body. Keep generated results, body measures and shared model product registries free of generator-specific product unions and anatomical field names. If the picture requires a law that needs more rig data, add a value any body can supply, such as a mass, limit or site.

## Ownership and registries

`@automovie/interface` holds cross-package types only. The executable SDK, database, sessions and stores belong to `@automovie/compiler`.

- Keep a type used by one package inside that package, and never leak a downstream package's error type into a lower-layer contract. Keep all source type-only with no runtime dependency.
- Declare authored intent and inputs as plain data so compiler planners can skip or share costly work before execution under [demand rules](../../../../../.agents/skills/optimization/work.md#demand). Let a declaration state motion by a path, cycle, constraint or base motion with a target, and add a force or material value only where [the picture needs it](../../../../../.agents/skills/optimization/work.md#method). Derived outputs belong on result types that the compiler fills.
- Distinguish target contract capabilities from what current engines implement: keep declarations general and represent unsupported laws through typed findings rather than encoding temporary engine workarounds in contracts.
- Name contract files `IAutoMovie<Name>.ts` and tag files `AutoMovie<Name>.ts`, with no package name in either prefix. Never have a public interface extend or expose an unexported type under `src/internal/`.
- Declare generator inputs and model products through open augmentable registries so adding a generator never edits this package to list its product names or tags.
- Keep each existing `kind` discriminant and tag every new union with `type`.

## Test a type

Write declarations with each new or changed type before any compiler code reads it. Require all three conditions.

1. Two different actions, and two bodies with different joint hierarchies, use it with only the values changed.
2. Its documentation defines it without naming an action, body part or body.
3. Every combination it admits with other types has one meaning.

When a type fails the first or second test, declare the capability its cases share. For example, replace a type for a hand closing a button with an attachment between two declared sites that begins at a declared instant. When it fails the third, narrow it until the meaningless combination cannot be written.
