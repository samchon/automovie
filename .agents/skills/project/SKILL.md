---
name: project
description: Decides what the compiler, a declaration, a consumer and each package may compute, refuse and import. Use when adding or moving a calculation, a capability or a package dependency.
---

# Project

Record a decision for the whole repository here and a decided exclusion, with its reopening condition, in the JSDoc of the closest type or the package document that covers the feature.

## Compiler ownership

The compiler is `@automovie/compiler` together with the implementation packages whose queries it installs. It owns domain algorithms, physical calculations, admission, selection, solving, sampling, validation and optimization, each in a registered query, a compiler service, with every input explicit.

Judge an expression by what it decides: even a single multiplication belongs to the compiler when it derives a physical result, such as mass from density and volume. A helper, callback, table or SDK-shaped wrapper cannot move that responsibility into a declaration or consumer.

Primitives, templates, models and environments describe the intended result by composing SDK declarations. They may use simple, readable arithmetic on authored parameters, such as `width / 2`. Never replace arithmetic with a wrapper to satisfy a syntactic check.

Consumers compose public SDK operations and use their results. The host supplies declarations and I/O. If a capability is missing, extend its compiler service in general form. Never substitute a local heuristic, store or fallback.

### General engine

The engine is the set of compiler services that plan, solve, simulate and play motion. It works on joint hierarchies with limits and masses, frames, constraints with priorities and tolerances, contacts and attachments that begin and end, paths, time and dependencies. It knows no action, body part or human, so the same unchanged code plays a person, a horse and a machine.

A motion is a declaration and a body is rig data. Adding either changes no engine code, and no package implements a single motion. That a declaration may hold no domain calculation is no reason to move an action's data into the engine. Product packages and the scaffold provide only general capability, and finished content stays in productions.

Define engine work by the general capability it adds, never by the cases that fail. A rule that serves one action or one body part shows a wrong design, and so does code that grows with the number of motions or bodies. The work is complete when a new declaration plays on the unchanged engine, however many earlier cases pass.

Delete a part that breaks these rules whole and write it new. Its size, its users, its passing tests and the effort spent on it are no reason to keep it.

### Refusal

Every combination the authoring types allow compiles, unless it needs a missing physical law or is refused under [solve and search](../optimization/solving.md#accept) or [accuracy](../optimization/accuracy.md#check-an-interval). Expose a missing design choice as an authored parameter instead of refusing.

Scope a refusal to the action that fails. Another action fails with it only through a declared hard dependency on it.

## Packages

- Keep a type with the package that uses it. When a contract crosses package boundaries, put the shared part in `interface` and import it by type.
- Consumers import the compiler SDK only from `@automovie/compiler`. Implementation packages never import it. They reach the compiler only through the `interface` registration and read contracts that it injects.
- From highest to lowest the implementation layers are `film`, `kinematics`, `physics`, `geometry`, then `interface`. Each may import lower layers.
- Among these layers, `human` imports only `geometry` and `interface`, and only `film` imports `human`, because the engine receives a body as data.
- Declaration packages depend only on `interface` in shipped source, and no product package depends on `archetypes`.
- `render` imports the executable SDK and the public roots of implementation packages and `exchange` only to draw their products.
- Only `render` and `viewer` expose `three.js` in their public surface. A subject module outside the barrel may import it to build what is drawn.
- Only `cli`, `host` and `evidence` import `node:` in shipped source. Unpublished scripts may import it too. Keep the remaining SDK code browser-compatible.
