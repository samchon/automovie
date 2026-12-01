---
name: project
description: Defines the automovie product contract, package boundaries and commands.
---

# Project

## Product contract

AutoMovie produces reproducible geometry, staging, motion and timing from an LLM-authored screenplay for film diffusion. Preserve determinism, authorability and reviewability when adding visual detail.

### Coarse models, detailed motion

Develop and verify motion on coarse models, authoring it to realize the intended performance and interactions. Enable detail on the same entity for delivery when commissioned.

### Representations

By default a person is the polygon man, an object comes from `archetypes`, and anything else is a coarse form. An object the hint does not need stays a screenplay description.

Use 2D images, external meshes or crafted forms when they are supported and commissioned. Recover curves only for deformation, parametric control or internalization. Recover from generated views only with independent evidence of calibration and recoverability.

### Commissions

The scaffold owns the [screenplay routes](../../../packages/template/scaffold/instructions/.agents/skills/story/workflow/routes.md). Its narrative passes run brief → screenplay for a short and settings → treatments → scripts → screenplay for long work.

| Commission | Ends at |
| --- | --- |
| Screenplay only | The text |
| Film-generation hint | Whole video of required scenes' staging and motion |
| Standalone asset | The asset verified in its commissioned use |
| Finished video | Direct 3D render or output from a chosen diffusion workflow |

Supporting stills or isolated clips do not complete a film-generation hint. Inspect the commissioned artifact and report unverified stages.

A production's performance is kinematic, authored and verified against the engine's supported constraints. Simulation serves only a response the screenplay decides and the kinematic performance cannot show.

A production records its adopted decisions in its own `PROJECT.md` and its creative instructions in `docs/instructions`.

### Authorable capability

Put authorable types in `interface` as closed unions and parameters. Add a new kind of object or motion as an additive axis of the owning contract and package.

Product packages and the scaffold provide general capability. Keep finished content in productions to preserve the subject-independence benchmark, and extend the owning package when the product cannot express commissioned work.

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

Each package's `AGENTS.md` [defines the package and lists the points to note](../prompting/structure.md#entry-files) when changing it.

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

The motion SDK is the public motion API of `engine` and `motions`, typed by `interface`. An action template composes that API with entity data; add a reusable operation it needs at the owning package.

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

- Workspace Node is 22.23.2, the minimum for Human and generated projects.
- `pnpm run build` compiles with correctness lint and native declaration guards.
- `website.yml` deploys the website on matching pushes to `master`.

Keep the Node floor: older Node 22 loaders can expose an unevaluated ES module in a mixed CommonJS and ES-module graph.
