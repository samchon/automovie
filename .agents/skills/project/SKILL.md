---
name: project
description: Defines the AutoMovie product contract, package boundaries and commands.
---

# Project

Record a project decision in this skill, or in the owning folder's `AGENTS.md` when it holds only in that folder.

## Product contract

AutoMovie produces reproducible geometry, staging, motion and timing from an LLM-authored screenplay for video diffusion. The screenplay sets what the audience experiences. Film authoring develops its staging and presentation.

Author and verify the performance kinematically on coarse models. By default a person is the polygon man, the rigid Human figure, an object comes from `archetypes`, and anything else is a coarse form. An object the hint does not need stays a screenplay description.

Enable detail on the same entity only for a commissioned delivery. Use 2D images, external meshes or crafted forms only when they are supported and commissioned.

A commission may end at a screenplay, a film-generation hint on video for the staging and motion of every required scene, a standalone asset or a finished video. Inspect the commissioned artifact and report unverified stages.

### Authorable capability

Put authorable types in `interface` as closed unions and parameters. Extend them only by a [general capability](#general-engine) they lack.

Product packages and the scaffold provide only general capability. Keep finished content in productions.

## Compiler ownership

The compiler here is `@automovie/compiler` together with the implementation packages whose queries it installs. A compiler service is one such registered query. Run each solve inside one. Keep each service deterministic under the [declared order](../optimization/work.md#order), with every input explicit.

The compiler owns domain algorithms, physical calculations, admission, selection, solving, sampling, validation and optimization. Judge an expression by what it decides: even a single multiplication belongs to the compiler when it derives a physical result such as mass from density and volume. A helper, callback, table or SDK-shaped wrapper cannot move that responsibility into a declaration or consumer.

`@automovie/compiler` decides reuse across requests and edits, and each service which of its own prepared states stays valid.

Primitives, templates, models and environments describe the intended result by composing SDK declarations. A declaration may use simple, readable arithmetic on authored parameters, such as `width / 2`. Never replace arithmetic with a wrapper to satisfy a syntactic check. Verify the compiled result against the intended behavior and independent evidence, including boundary cases.

Consumers compose public SDK operations and use their results. The host supplies declarations and I/O. If a capability is missing, extend its compiler service in [general form](#general-engine). Never substitute a local heuristic, store or fallback.

### General engine

The engine is the set of compiler services that plan, solve, simulate and play motion. It works on joint hierarchies with limits and masses, frames, constraints with priorities and tolerances, contacts and attachments that begin and end, paths, time and dependencies. It knows no action, body part or human, so the same unchanged code plays a person, a horse and a machine.

A motion is a declaration and a body is rig data. Adding either changes no engine code, and no package implements a single motion. That a declaration may hold no domain calculation is no reason to move an action's data into the engine.

The compiler lowers a declaration to a representation that names no action and runs general passes over it. The passes emit prepared data, which playback reads under [stage](../optimization/work.md#stage). Every combination the authoring types allow compiles, except what [refusal](#refusal) covers.

Define engine work by the general capability it adds, never by the cases that fail. A rule that serves one action or one body part shows a wrong design, and so does code that grows with the number of motions or bodies. The work is complete when a new declaration plays on the unchanged engine, however many earlier cases pass.

Delete a part that breaks these rules whole and write it new. Its size, its users, its passing tests and the effort spent on it are no reason to keep it.

### Evidence

Use the established method for each problem where one exists, and invent none in its place.

Where an open-source implementation exists, cite the implementation and tests that the [optimization](../optimization/SKILL.md) research read for each domain algorithm, solver and numerical coefficient, with its revision and source location. Authored proportions such as half a width need no citation.

If evidence for a law is missing, record the gap, leave the unsupported behavior unavailable and continue independent work. Never invent a provisional value.

Human laws and calibrations need no such citation. They cover the body, face, limbs, skin and the garment fitting services of `@automovie/human`. Cloth material laws in `@automovie/physics` follow the general rule.

- Their evidence is the basis that the Human research skill records for each rule or preset, plus firsthand visual verification.
- Never refuse, remove or leave unavailable a Human law or calibration for lack of a source.
- Replace one only when a measurement shows a better result or when it stores the values of one body.

### Refusal

Refuse a request for a missing physical law. Refuse or report a solve under [solve and search](../optimization/solving.md#accept) and an interval under [accuracy](../optimization/accuracy.md#check-an-interval). Expose a missing design choice as an authored parameter instead of refusing.

Scope a refusal to the action that fails. Another action fails with it only through a declared hard dependency on it.

## Out of scope

Record each decided exclusion, with its reopening condition, in the JSDoc of the closest type or in the package document that covers the feature.

- Procedural Human excludes automatic likeness from photographs, strand physics and photographed skin texture. A production can commission such detail through supported external or crafted assets.
- Editing covers numerical face and body parameters, not general 3D editing. A section plane is only an inspection control.
- Portable delivery covers glTF and GLB files of generated content and an OpenTimelineIO cut.

## Packages

Each package's `AGENTS.md` states what it owns. When creating a package, write that file and add the package to the root member table.

- Keep a type with the package that uses it. When a contract crosses package boundaries, put the shared part in `interface` and import it by type.
- Consumers import the compiler SDK only from `@automovie/compiler`.
- Implementation packages never import the executable SDK. They reach the compiler only through the `interface` registration and read contracts that `compiler` injects.
- From highest to lowest the implementation layers are `film`, `kinematics`, `physics`, `geometry`, then `interface`. Each may import lower layers.
- Among these layers, `human` imports only `geometry` and `interface`, and only `film` imports `human`, because the [engine](#general-engine) receives a body as data.
- Declaration packages depend only on `interface` in shipped source.
- `render` imports the executable SDK and the public roots of implementation packages and `exchange` only to draw their products.
- No product package depends on `archetypes`.
- Only `render` and `viewer` expose `three.js` in their public surface. A subject module outside the barrel may import it to build what is drawn.
- Only `cli`, `host` and `evidence` import `node:` in shipped source. Unpublished scripts, such as `motions/src/executable/`, may import it too. Keep the remaining SDK code browser-compatible.

## Productions

Productions live in [automovie-examples](https://github.com/samchon/automovie-examples). Its optional local checkout, `examples/`, keeps an independent pnpm workspace and links this repository's packages by relative path.

### What a production owns

A production owns every scaffold file except `AGENTS.md` and `.agents/**`. A forced reinstall updates only the instructions AutoMovie wrote and adds what is missing. It keeps every instruction a user added or changed, existing production files and dependency versions.

The packages own every behavior a production needs, each as an exported function, plugin, preset or CLI command. A production's `vite.config.ts` imports nothing from AutoMovie, and its commands apply what their own pages need through Vite's API. AutoMovie commands read a production's configuration the way its tool does, so a customization the tool accepts is never dropped.

The scaffold ships no machinery, tests of AutoMovie's own code or unused fixtures. Nothing in a production reveals this repository, such as a release version, license, private catalog name or unused build policy.

## Runtime and commands

Keep Node 22.23.2 as the `engines.node` floor of every package and generated project, because older Node 22 loaders can expose an unevaluated ES module in a mixed CommonJS and ES-module graph.

Build packages with `pnpm run build`, which also runs their correctness lint.
