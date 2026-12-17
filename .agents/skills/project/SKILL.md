---
name: project
description: Defines the automovie product contract, package boundaries and commands.
---

# Project

## Product contract

AutoMovie produces reproducible geometry, staging, motion and timing from an LLM-authored screenplay for film diffusion. The screenplay sets what the audience experiences. Film authoring develops its staging and presentation. Preserve determinism, authorability and reviewability when adding visual detail.

### Coarse models, detailed motion

Author and verify the intended performance and interactions on coarse models. Enable detail on the same entity for a commissioned delivery.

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

Author and verify a production's performance kinematically, against the engine's supported constraints. Simulate only as the root `optimization` skill allows.

### Authorable capability

Put authorable types in `interface` as closed unions and parameters. Add a new kind of object or motion as an additive axis of the owning contract and package.

Product packages and the scaffold provide only general capability. Keep finished content in productions to preserve the subject-independence benchmark. Extend the owning package when the product cannot express commissioned work.

## Out of scope

Record each decided exclusion, with its reopening condition, in the JSDoc of the closest type.

Procedural Human covers numerically authored face, body, brow, surface hair and skin regions. Archetypes drafts, fits and dresses patterned garments on it. Recovery turns photo measurements the user confirms into editable Human parameters and reports its automatic estimates separately. Human excludes automatic likeness from photographs, strand physics and photographed skin texture. A production can commission such detail through supported external or crafted assets.

Elsewhere the product covers only:

- ornate decoration's geometry, such as profiles, sweeps and booleans;
- a section plane only as an inspection control;
- numerical face and body editing, not general 3D editing;
- [glTF and GLB export](../../../packages/exchange/docs/export.md) of generated models, selections and scenes at rest, as snapshots or with bound clips, fitted garment layers as one static snapshot, plus shot files and a timeline for hard-cut production ranges;
- generated output as fixed bytes with provenance.

## Packages

| Package | Owns |
| --- | --- |
| `interface` | Pure contracts, with the authoring AST |
| `core` | Deterministic computation, admission and universal machinery |
| `motions` | Action laws for every entity, and what runs them |
| `human` | The human figure generated from typed parameters by code |
| `archetypes` | Entity production: geometry, physical properties, joints and contact sites |
| `recovery` | Reference-mesh reconstruction and editable Human parameters from photos |
| `exchange` | Deterministic media decoding, inspection, glTF and GLB conversion, loss reports and output bytes |
| `render` | Scene building, drawing, passes, inspection and capture plans |
| `viewer` | The interactive display, a React library |
| `cli` | The `automovie` creator, production scaffold and launcher |
| `host` | Node APIs and production commands, including browser and encoder processes, checks and file publication |
| `evidence` | Optional integration for projects with existing review data |

Motion splits three ways:

- `motions` owns every action law and its vocabulary, whatever the entity.
- `core` keeps universal primitives and machinery, such as retargeting.
- `archetypes` supplies entities with their joints and contact sites, and holds no motion.

The motion SDK is the public motion API of `core` and `motions`, typed by `interface`. An action template composes that API with entity data. Add a reusable operation it needs at the owning package.

Dependency and import boundaries:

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

## Commands

Keep Node 22.23.2 as the floor for Human and generated projects. Older Node 22 loaders can expose an unevaluated ES module in a mixed CommonJS and ES-module graph.

- `pnpm run build` compiles packages with correctness lint. [CI](../development/testing/running.md#ci) checks emitted declarations separately.
- Follow the [CI dispatch rules](../development/testing/running.md#ci) for site verification and deployment.
