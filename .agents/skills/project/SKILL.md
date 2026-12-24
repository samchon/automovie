---
name: project
description: Defines the AutoMovie product contract, package boundaries and commands.
---

# Project

Record a project decision in this skill, or in the owning folder's `AGENTS.md` when it holds only in that folder.

## Product contract

AutoMovie produces reproducible geometry, staging, motion and timing from an LLM-authored screenplay for video diffusion. The screenplay sets what the audience experiences. Film authoring develops its staging and presentation. Preserve determinism, authorability and reviewability when adding visual detail.

### Coarse models, detailed motion

Author and verify the intended performance and interactions kinematically on coarse models, against the compiler's supported constraints. Simulate only as [optimization](../optimization/SKILL.md) allows. Enable detail on the same entity for a commissioned delivery.

### Representations

By default a person is the polygon man, the rigid Human figure that motion verification and diffusion hints use. An object comes from `archetypes`, and anything else is a coarse form. An object the hint does not need stays a screenplay description.

Use 2D images, external meshes or crafted forms when they are supported and commissioned. Recover curves from a mesh only under [mesh recovery](../3d-modeling/crafting/recovery.md). Recover from generated views only with independent evidence of calibration and recoverability.

### Commissions

The scaffold owns the [screenplay routes](../../../packages/cli/scaffold/instructions/.agents/skills/story/workflow/routes.md).

| Commission | Ends at |
| --- | --- |
| Screenplay only | The text |
| Film-generation hint | Whole video of required scenes' staging and motion |
| Standalone asset | The asset verified in its commissioned use |
| Finished video | Direct 3D render or output from a chosen diffusion workflow |

Inspect the commissioned artifact and report unverified stages.

### Authorable capability

Put authorable types in `interface` as closed unions and parameters. Extend them only by a [general capability](#general-engine) they lack.

Product packages and the scaffold provide only general capability. Keep finished content in productions.

## Compiler ownership

In these rules, the compiler is `@automovie/compiler` together with the implementation packages whose queries it installs. A compiler service is one such registered query. Run each solve inside a registered compiler service. Keep each compiler service deterministic under the [declared order](../optimization/work.md#order), with every input explicit.

Primitives, templates, models and environments describe the intended result by composing SDK declarations. A declaration may use simple arithmetic on authored parameters. For example, mirror a declared offset with `-offset` or express a design dimension as `width / 2`. Keep the expression readable. Never replace arithmetic with a wrapper to satisfy a syntactic check.

Judge an expression by what it decides. Even a single multiplication belongs to the compiler when it derives a physical result such as mass from density and volume. The compiler owns domain algorithms, physical calculations, admission, selection, solving, sampling, validation and optimization. A helper, callback, table or SDK-shaped wrapper cannot move that responsibility into a declaration or consumer.

A compiler service decides which of its own prepared states, such as a simulation checkpoint, stays valid for its inputs. `@automovie/compiler` decides reuse across requests and edits, including what to recompute and whether an archive is reusable.

Consumers compose public SDK operations and use their results. The host supplies declarations and I/O. The compiler decides what changed and how to handle failure. If a capability is missing, extend its compiler service in [general form](#general-engine). Never substitute a local heuristic, store or fallback.

Review each primitive, template, model and environment from its intended use. Establish the action, composition, shape or spatial relation it promises. Check the parameters, units, frames, contacts, limits and variation it declares. Correct mistaken declarations and remove unjustified choices. Verify the compiled result against the intended behavior and independent evidence, including boundary cases.

### General engine

The engine is the set of compiler services that plan, solve, simulate and play motion. It works on joint hierarchies with limits and masses, frames, constraints with priorities and tolerances, contacts and attachments that begin and end, paths, time and dependencies. It knows no action, body part or human, so the same unchanged code plays a person, a horse and a machine.

A motion is a declaration and a body is rig data. Adding either changes no engine code, and no package implements a single motion. An action's data and authored relationships stay in its declaration. That a declaration may hold no domain calculation is no reason to move them into the engine.

The compiler validates a declaration, lowers it to a representation that names no action, orders the work by dependency and runs general passes over it. The passes emit prepared data, which playback reads under [stage](../optimization/work.md#stage). Every combination the authoring types allow compiles, except what [refusal](#refusal) covers.

Define engine work by the general capability it adds, never by the cases that fail. A rule that serves one action shows a wrong design. So does a rule for one body part, and so does code that grows with the number of motions or bodies. The work is complete when a new declaration plays on the unchanged engine, however many earlier cases pass.

Delete a part that breaks these rules whole and write it new. Its size, its users, its passing tests and the effort spent on it are no reason to keep it.

### Evidence

Use the established method for each problem where one exists, and invent none in its place.

Where an open-source implementation exists, cite the implementation and tests that the [optimization](../optimization/SKILL.md) research read for each domain algorithm, solver and numerical coefficient, with its revision and source location. Authored proportions such as half a width express design intent and need no algorithm citation. If evidence for a law is missing, record the gap, leave the unsupported behavior unavailable and continue independent work. Never invent a provisional value.

Human laws and calibrations need no such citation. They cover the body, face, limbs, skin and the garment fitting services of `@automovie/human`. Cloth material laws in `@automovie/physics` follow the general rule. Their evidence is the basis that the Human research skill records for each rule or preset, plus firsthand visual verification. An upstream source helps but is never a precondition. Never refuse, remove or leave unavailable a Human law or calibration for lack of a source. Replace one only when a measurement shows a better result or when it stores the values of one body.

### Refusal

Refuse a request for a missing physical law. Refuse or report a solve under [solve and search](../optimization/solving.md#accept) and an interval under [accuracy](../optimization/accuracy.md#check-an-interval). Expose a missing design choice as an authored parameter instead of refusing. Scope a refusal to the action that fails. Another action fails with it only through a declared hard dependency on it.

## Out of scope

Record each decided exclusion, with its reopening condition, in the JSDoc of the closest type or in the package document that covers the feature.

Procedural Human covers numerically authored face, body, brow, surface hair and skin regions, patterned garments fitted on the wearer, and editable parameters from photo measurements the user confirms. It excludes automatic likeness from photographs, strand physics and photographed skin texture. A production can commission such detail through supported external or crafted assets.

Elsewhere the product covers only:

- ornate decoration's geometry, such as profiles, sweeps and booleans;
- a section plane only as an inspection control;
- numerical face and body editing, not general 3D editing;
- portable delivery under the [delivery guide](../../../packages/exchange/docs/export.md): glTF and GLB files of generated content and an OpenTimelineIO cut;
- generated output as fixed bytes with provenance.

## Packages

The table assigns responsibility. Check the workspace for available packages and public exports before importing. When creating a package directory, give the package its own `AGENTS.md` and add it to this table and to the root member table.

| Package | Owns |
| --- | --- |
| `interface` | Authoring AST, shared data contracts and the query registration and read types that several packages use |
| `compiler` | Executable SDK, sessions, database, dependency tracking, stores, registration of requested queries and binding of prepared readers to revisions |
| `geometry` | Shared numerical and geometric operations, static narrowphase such as separation and penetration of shapes at rest, and model and environment queries |
| `human` | Human generation and queries, shared skeleton, skin binding, and garment-wearer and dressing queries |
| `physics` | Continuous collision and clearance, contact, the sewn garment drape solve that dressing calls, and physical integration services |
| `kinematics` | Motion compilation, timing, retargeting, simulation orchestration, motion checks and preparation of playback readers |
| `film` | Edit layout, camera, optics, shot checks, take admission and production playback |
| `motions` | Primitive and template declarations for every entity and their declaration builders |
| `archetypes` | Model, garment and environment declarations, including authored joint and contact data |
| `recovery` | Reference-mesh reconstruction, camera and sparse-map estimation from images, and editable Human parameters from photos |
| `exchange` | Deterministic media decoding, inspection, glTF and GLB conversion, loss reports and output bytes |
| `render` | Drawing compiler products, passes, inspection, capture requests and GPU resources |
| `viewer` | The interactive display, a React library |
| `cli` | The `automovie` creator, production scaffold and launcher |
| `host` | Node APIs and production commands, including browser and encoder processes, SDK check requests and file publication |
| `evidence` | Citation checks across a production's settings, treatments, scripts, screenplay and code |

Dependency and import boundaries:

- Keep a type with the package that uses it. When a contract crosses package boundaries, put the shared part in `interface` and import it by type.
- Consumers import the compiler SDK only from `@automovie/compiler`.
- Implementation packages never import the executable SDK. They reach the compiler only through the `interface` registration and read contracts that `compiler` injects.
- From highest to lowest the implementation layers are `film`, `kinematics`, `physics`, `geometry`, then `interface`. Each may import lower layers.
- Among these layers, `human` imports only `geometry` and `interface`, and only `film` imports `human`, because the [engine](#general-engine) receives a body as data.
- Declaration packages depend only on `interface` in shipped source.
- `render` imports the executable SDK and the public roots of implementation packages and `exchange` only to draw their products.
- No product package depends on `archetypes`.
- Only `render` and `viewer` expose `three.js` in their public surface.
  - A subject module outside the barrel may import it to build what is drawn.
- Only `cli`, `host` and `evidence` import `node:` in shipped source.
  - Unpublished scripts, such as `motions/src/executable/`, may import it too.
  - Keep the remaining SDK code browser-compatible. Its caller supplies I/O.

## Productions

Productions live in [automovie-examples](https://github.com/samchon/automovie-examples). Its optional local checkout, `examples/`, keeps an independent pnpm workspace and lockfile and links this repository's packages by relative path.

### What a production owns

A production owns every scaffold file except `AGENTS.md` and `.agents/**`. A forced reinstall at a standalone or workspace root updates the instructions AutoMovie wrote and removes those it no longer ships. It keeps every instruction a user added or changed. It also adds missing starters and catalog entries. Preserve existing production files and dependency versions.

The packages own every behavior a production needs, such as bundling setup, checks, the test runner and the capture and render hosts. Each ships as an exported function, plugin, preset or CLI command. A production's `vite.config.ts` is a plain Vite config that imports nothing from AutoMovie. An AutoMovie command that starts Vite applies what its own pages need through Vite's API. Fix any other Vite requirement at its packaging or owner package.

The scaffold ships no machinery, tests of AutoMovie's own code or unused fixtures. Nothing in a production reveals this repository: no release version, license, private catalog name or build policy for a package the production does not use. AutoMovie commands read a production's configuration the way its tool does, so a rename or customization the tool accepts is never dropped.

## Runtime and commands

Keep Node 22.23.2 as the `engines.node` floor of every package and generated project. Older Node 22 loaders can expose an unevaluated ES module in a mixed CommonJS and ES-module graph.

Build packages with `pnpm run build`, which also runs their correctness lint.
