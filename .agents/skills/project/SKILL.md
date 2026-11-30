---
name: project
description: Defines the automovie product contract, package boundaries and commands.
---

# Project

## Product contract

AutoMovie produces reproducible geometry, staging, motion and timing from an LLM-authored screenplay for film diffusion. Preserve determinism, authorability and reviewability when adding visual detail.

### Coarse models, detailed motion

Develop and verify motion on coarse models, and author it to realize the intended performance and interactions. Enable detail on the same entity for delivery when commissioned.

### Representations

By default a person is the polygon man, an object comes from `archetypes`, and anything else is a coarse form. An object the hint does not need stays a screenplay description.

Use supported, commissioned 2D images, external meshes or crafted forms. Recover curves only for deformation, parametric control or internalization. Require independent evidence of calibration and recoverability before recovering from generated views.

### Commissions

The scaffold owns the [screenplay routes](../../../packages/template/scaffold/instructions/.agents/skills/story/workflow/routes.md). Its narrative passes run brief → screenplay for a short and settings → treatments → scripts → screenplay for long work.

| Commission | Ends at |
| --- | --- |
| Screenplay only | The text |
| Film-generation hint | Whole video of required scenes' staging and motion |
| Standalone asset | The asset verified in its commissioned use |
| Finished video | Direct 3D render or output from a chosen diffusion workflow |

Supporting stills or isolated clips do not complete a film-generation hint.

A production's performance is kinematic, authored and verified against the engine's supported constraints. Simulation serves only a response the screenplay decides and the kinematic performance cannot show.

Inspect the commissioned artifact and report unverified stages.

A production records its adopted decisions in its own `PROJECT.md` and its creative instructions in `docs/instructions`.

### Authorable capability

Put authorable types in `interface` as closed unions and parameters. Add a new kind of object or motion as an additive axis of the owning contract and package.

Product packages and the scaffold provide general capability. Extend the owning package when the product cannot express commissioned work. Keep finished content in productions to preserve the subject-independence benchmark.

## Out of scope

Each decided exclusion is recorded in the JSDoc of the closest type with its reopening condition.

### Likeness and appearance

Procedural Human covers numerically authored face, body, brow, surface hair, skin regions and basic underwear. Its exclusions include automatic likeness from photographs, strand physics, other wardrobe and photographed skin texture. A production can commission detail through supported external or crafted assets.

### Ornate decoration

The general geometry to author ornate decoration is in scope: non-convex profiles, sweeps, booleans and external models. Decoration as content is excluded.

### Cutaways

A section plane as an inspection control is in scope. A cutaway as a delivered frame or an authored camera field is excluded.

### Export and editing

Numerical face and body editing and static face GLTF/GLB export are in scope. Scene export and general 3D editing are excluded.

### Generated output

Fixed bytes with provenance are in scope. Nondeterministic completion is excluded.

## Packages

Each package's `AGENTS.md` states what it owns, how to extend it and its own checks.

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

Motion splits three ways. `motions` owns every action law, for people and for animals, vehicles, fixtures and props. `engine` keeps universal motion primitives and machinery with cited practice and no action vocabulary. `archetypes` produces the moving entity and its data tables, such as species gaits and vehicle parameters, and plans no motion.

The motion SDK is the public motion API of `@automovie/engine` and `@automovie/motions`, typed by `@automovie/interface`. An action template composes that API with entity data. Add a reusable operation at its owning package when a template needs one.

No product package depends on `archetypes`.

Only `render` and `viewer` expose `three.js` in their public surface. A package's subject module, kept out of its barrel, may import it to build what the instrument draws.

`render` plans and draws but launches nothing. Files, processes and pages reach it through hosts, which `viewer` and `cli` implement.

### Productions

Productions live in [automovie-examples](https://github.com/samchon/automovie-examples). Its optional local checkout, `examples/`, keeps an independent pnpm workspace and lockfile and links this repository's packages by relative path.

## Commands

- Workspace Node is 22.23.2, the minimum for Human and generated projects.
- `pnpm run build` compiles with correctness lint and native declaration guards.
- `pnpm run evidence` separately checks checklist answers.
- `build.yml` builds and `test.yml` runs the suite.
  - `website.yml` also deploys on pushes to `master`.

The Node floor exists because older Node 22 loaders can expose an unevaluated ES module in a mixed CommonJS and ES-module graph.
