---
name: project
description: Defines the automovie product contract, package boundaries and commands.
---

# Project

## Product contract

AutoMovie produces reproducible geometry, staging, motion and timing from an LLM-authored screenplay for film diffusion. Preserve determinism, authorability and reviewability when adding visual detail.

### Coarse models, detailed motion

Author and verify the intended performance and interactions on coarse models. Enable detail on the same entity for a commissioned delivery.

### Representations

By default a person is the polygon man, an object comes from `archetypes`, and anything else is a coarse form. An object the hint does not need stays a screenplay description.

Use 2D images, external meshes or crafted forms when they are supported and commissioned. Recover curves only for deformation, parametric control or internalization. Recover from generated views only with independent evidence of calibration and recoverability.

### Commissions

The scaffold owns the [screenplay routes](../../../packages/template/scaffold/instructions/.agents/skills/story/workflow/routes.md).

| Commission | Ends at |
| --- | --- |
| Screenplay only | The text |
| Film-generation hint | Whole video of required scenes' staging and motion |
| Standalone asset | The asset verified in its commissioned use |
| Finished video | Direct 3D render or output from a chosen diffusion workflow |

Inspect the commissioned artifact and report unverified stages.

Author and verify a production's performance kinematically, against the engine's supported constraints. Simulate only a response the screenplay decides and kinematic motion cannot show.

A production records its adopted decisions in its own `PROJECT.md` and its creative instructions in `docs/instructions`.

### Authorable capability

Put authorable types in `interface` as closed unions and parameters. Add a new kind of object or motion as an additive axis of the owning contract and package.

Product packages and the scaffold provide only general capability. Keep finished content in productions to preserve the subject-independence benchmark. Extend the owning package when the product cannot express commissioned work.

## Out of scope

Record each decided exclusion, with its reopening condition, in the JSDoc of the closest type.

Procedural Human covers numerically authored face, body, brow, surface hair, skin regions and basic underwear. Its exclusions include automatic likeness from photographs, strand physics, other wardrobe and photographed skin texture. A production can commission such detail through supported external or crafted assets.

Elsewhere the product covers only:

- ornate decoration's geometry, such as profiles, sweeps and booleans;
- a section plane only as an inspection control;
- numerical face and body editing, not general 3D editing;
- static face GLTF/GLB export, not scene export;
- generated output as fixed bytes with provenance.

## Packages

| Package | Owns |
| --- | --- |
| `interface` | Pure contracts, with the authoring AST |
| `engine` | Deterministic computation, admission and universal machinery |
| `motions` | Action laws for every entity, and what runs them |
| `human` | The human figure generated from typed parameters by code |
| `archetypes` | Entity production: geometry, affordances and data tables |
| `recovery` | Reference-mesh reconstruction |
| `ingest` | Deterministic decoding and inspection of external media bytes |
| `render` | Scene building, drawing, passes, inspection and capture plans |
| `viewer` | The interactive display, a React library |
| `cli` | The `automovie` creator and capture, render and review hosts |
| `evidence` | Engineering and optional narrative checks for native Evidence |
| `template` | Shipped production prompts, contracts and config |

Motion splits three ways:

- `motions` owns every action law and its vocabulary, whatever the entity.
- `engine` keeps universal primitives and machinery, such as retargeting.
- `archetypes` supplies entities and data, such as gaits, but plans no motion.

The motion SDK is the public motion API of `engine` and `motions`, typed by `interface`. An action template composes that API with entity data. Add a reusable operation it needs at the owning package.

Dependency and import boundaries:

- No product package depends on `archetypes`.
- Only `render` and `viewer` expose `three.js` in their public surface.
  - A subject module outside the barrel may import it to build what is drawn.
- Only `cli`, `evidence` and `template` import `node:` in `src/`.
  - Unpublished scripts, such as `motions/src/executable/`, may import it too.
  - The rest must run in a browser page; a caller or host does their I/O.
- `render` plans and draws but launches nothing; `viewer` and `cli` host it.

### Productions

Productions live in [automovie-examples](https://github.com/samchon/automovie-examples). Its optional local checkout, `examples/`, keeps an independent pnpm workspace and lockfile and links this repository's packages by relative path.

## Commands

Keep Node 22.23.2 as the floor for Human and generated projects. Older Node 22 loaders can expose an unevaluated ES module in a mixed CommonJS and ES-module graph.

- `pnpm run build` compiles with correctness lint and native declaration guards.
- `website.yml` deploys the website on matching pushes to `master`.
