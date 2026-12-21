---
name: project
description: Defines the automovie product contract, package boundaries and commands.
---

# Project

## Product contract

AutoMovie produces reproducible geometry, staging, motion and timing from an LLM-authored screenplay for film diffusion. The screenplay sets what the audience experiences. Film authoring develops its staging and presentation. Preserve determinism, authorability and reviewability when adding visual detail.

### Coarse models, detailed motion

Author and verify the intended performance and interactions kinematically on coarse models, against the compiler's supported constraints. Simulate only as [optimization](../optimization/SKILL.md) allows. Enable detail on the same entity for a commissioned delivery.

### Representations

By default a person is the polygon man, an object comes from `archetypes`, and anything else is a coarse form. An object the hint does not need stays a screenplay description.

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

Put authorable types in `interface` as closed unions and parameters. Add a new kind of object or motion as an additive axis of the owning contract and package.

Product packages and the scaffold provide only general capability. Keep finished content in productions to preserve the subject-independence benchmark.

## Compiler ownership

In these rules, the compiler is `@automovie/compiler` together with the implementation packages whose queries it installs. A compiler service is one such registered query. Run each solve inside a registered compiler service. Keep each compiler service deterministic under the [declared order](../optimization/work.md#order), with every input explicit.

Primitives, templates, models and environments describe the intended result by composing SDK declarations. A declaration may use simple arithmetic on authored parameters. For example, mirror a declared offset with `-offset` or express a design dimension as `width / 2`. Keep the expression readable. Never replace arithmetic with a wrapper to satisfy a syntactic check.

Judge an expression by what it decides. Even a single multiplication belongs to the compiler when it derives a physical result such as mass from density and volume. The compiler owns domain algorithms, physical calculations, admission, selection, solving, sampling, validation and optimization. A helper, callback, table or SDK-shaped wrapper cannot move that responsibility into a declaration or consumer. Break a tie with a declared deterministic rule.

A compiler service decides which of its own prepared states, such as a simulation checkpoint, stays valid for its inputs. `@automovie/compiler` decides reuse across requests and edits, including what to recompute and whether an archive is reusable.

Consumers compose public SDK operations and use their results. The host supplies declarations and I/O. The compiler decides what changed and how to handle failure. If a capability is missing, extend its compiler service. Never substitute a local heuristic, store or fallback.

Review each primitive, template, model and environment from its intended use. Establish the action, composition, shape or spatial relation it promises. Check the parameters, units, frames, contacts, limits and variation it declares. Correct mistaken declarations and remove unjustified choices. Verify the compiled result against the intended behavior and independent evidence, including boundary cases.

### Evidence

Cite the open-source implementation and tests that the [optimization](../optimization/SKILL.md) research read for each domain algorithm, solver and numerical coefficient, with its revision and source location. Authored proportions such as half a width express design intent and need no algorithm citation. If evidence for a law is missing, record the gap, leave the unsupported behavior unavailable and continue independent work. Never invent a provisional value.

Human laws and calibrations are the exception. They cover the body, face, limbs, skin and the garment fitting services of `@automovie/human`. Cloth material laws in `@automovie/physics` follow the general rule. Their evidence is the basis that the Human research skill records for each rule or preset, plus firsthand visual verification. An upstream source helps but is never a precondition. Never refuse, remove or leave unavailable a Human law or calibration for lack of a source. Replace one only when a measurement shows a better result.

### Refusal

Refuse a request for a missing physical law. Refuse or report a solve under [solve and search](../optimization/solving.md#accept) and an interval under [accuracy](../optimization/accuracy.md#check-an-interval). Expose a missing design choice as an authored parameter instead of refusing. Scope a refusal to the action that fails. Another action fails with it only through a declared hard dependency on it.

## Out of scope

Record each decided exclusion, with its reopening condition, in the JSDoc of the closest type.

Procedural Human covers numerically authored face, body, brow, surface hair and skin regions. Archetypes declares patterned garments. Human queries fit and dress them on the wearer. Recovery turns photo measurements the user confirms into editable Human parameters and reports its automatic estimates separately. Human excludes automatic likeness from photographs, strand physics and photographed skin texture. A production can commission such detail through supported external or crafted assets.

Elsewhere the product covers only:

- ornate decoration's geometry, such as profiles, sweeps and booleans;
- a section plane only as an inspection control;
- numerical face and body editing, not general 3D editing;
- [glTF and GLB export](../../../packages/exchange/docs/export.md) of generated models, selections and scenes at rest, as snapshots or with bound clips, fitted garment layers as one static snapshot, plus shot files and a timeline for hard-cut production ranges;
- generated output as fixed bytes with provenance.

## Packages

The table assigns responsibility. Check the workspace for available packages and public exports before importing. Register each new package with its instructions when its directory is created.

| Package | Owns |
| --- | --- |
| `interface` | Authoring AST, shared data contracts and the query registration and read types that several packages use |
| `compiler` | Executable SDK, sessions, database, dependency tracking, stores, registration of requested queries and binding of prepared readers to revisions |
| `geometry` | Shared numerical and geometric operations, model and environment queries |
| `human` | Human generation and queries, shared skeleton, skin binding and garment queries |
| `physics` | Collision, contact, continuous clearance and physical integration services |
| `kinematics` | Motion compilation, timing, retargeting, simulation orchestration, motion checks and preparation of playback readers |
| `film` | Edit layout, camera, optics, shot checks, take admission and production playback |
| `motions` | Primitive and template declarations for every entity and their declaration builders |
| `archetypes` | Model, garment and environment declarations, including authored joint and contact data |
| `recovery` | Reference-mesh reconstruction and editable Human parameters from photos |
| `exchange` | Deterministic media decoding, inspection, glTF and GLB conversion, loss reports and output bytes |
| `render` | Drawing compiler products, passes, inspection, capture requests and GPU resources |
| `viewer` | The interactive display, a React library |
| `cli` | The `automovie` creator, production scaffold and launcher |
| `host` | Node APIs and production commands, including browser and encoder processes, SDK check requests and file publication |
| `evidence` | Optional integration for projects with existing review data |

Dependency and import boundaries:

- Keep a type with the package that uses it. When a contract crosses package boundaries, put the shared part in `interface` and import it by type.
- Consumers import the compiler SDK only from `@automovie/compiler`.
- Families depend only on the shared `interface` contracts for the registration and read operations that `compiler` injects.
- Implementation packages never import the executable SDK. From highest to lowest the layers are `film`, `kinematics`, the independent pair `human` and `physics`, `geometry`, then `interface`. Each may import lower layers. Declaration packages depend only on `interface` in shipped source.
- `render` imports the executable SDK and the public roots of implementation packages and `exchange` only to draw their products.
- No product package depends on `archetypes`.
- Only `render` and `viewer` expose `three.js` in their public surface.
  - A subject module outside the barrel may import it to build what is drawn.
- Only `cli`, `host` and `evidence` import `node:` in shipped source.
  - Unpublished scripts, such as `motions/src/executable/`, may import it too.
  - Keep the remaining SDK code browser-compatible. Its caller supplies I/O.
- The launcher resolves `@automovie/host/executable` from the production.

### Productions

Productions live in [automovie-examples](https://github.com/samchon/automovie-examples). Its optional local checkout, `examples/`, keeps an independent pnpm workspace and lockfile and links this repository's packages by relative path.

### What a production owns

A production owns every scaffold file except `AGENTS.md` and `.agents/**`. A forced reinstall at a standalone or workspace root replaces those instructions, removes retired ones and adds missing starters and catalog entries. Preserve existing production files and dependency versions.

The packages own every behavior a production needs, such as bundling setup, checks, the test runner and the capture and render hosts. Each ships as an exported function, plugin, preset or CLI command. A production's `vite.config.ts` is a plain Vite config that imports nothing from AutoMovie. An AutoMovie command that starts Vite applies what its own pages need through Vite's API. Fix any other Vite requirement at its packaging or owner package.

The scaffold ships no machinery, tests of AutoMovie's own code or unused fixtures. Nothing in a production reveals this repository: no release version, license, private catalog name or build policy for a package the production does not use. AutoMovie commands read a production's configuration the way its tool does, so a rename or customization the tool accepts is never dropped.

## Runtime and commands

Keep Node 22.23.2 as the floor for Human and generated projects. Older Node 22 loaders can expose an unevaluated ES module in a mixed CommonJS and ES-module graph.

`pnpm run build` compiles packages with correctness lint. CI checks emitted declarations and governs site verification and deployment.
