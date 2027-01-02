# Installed SDK

Use packages from one installation resolved beside the production's `PROJECT.md`. Before importing a package, add it to the production's `package.json`. Use `catalog:automovie` for SDK packages and `catalog:` for other default-catalog entries in `pnpm-workspace.yaml`.

Restore missing capture binaries with `pnpm exec playwright-core install ffmpeg chromium-headless-shell`.

## Declarations

Find declarations through each installed package's `exports` in `package.json`. Import only from published entries, never from `src`, `lib` or `internal`. Follow the declarations' JSDoc for units, frames, limits, defaults and findings.

Before writing or reviewing any declaration below, open its installed guide from the production and follow its local design and verification skills. Apply them to custom production declarations, helpers and callbacks. Keep calculations in the SDK.

| Declaration | Package | Guide |
| --- | --- | --- |
| Models, parts, garments and other coverings | `@automovie/archetypes` | `node_modules/@automovie/archetypes/AGENTS.md` |
| Buildings, rooms, ground and routes | `@automovie/environments` | `node_modules/@automovie/environments/AGENTS.md` |
| Motion primitives, templates and interactions | `@automovie/motions` | `node_modules/@automovie/motions/AGENTS.md` |

## SDK repairs

Correct faulty production inputs and custom declarations in the production. Never substitute a production calculation or patch an installed dependency.

For SDK issues, identify the package, resolved version, affected caller and smallest relevant declarations.

- If supported use fails, give the owner the expected behavior, actual result and findings.
- If no public operation fits, request the missing capability from its owner immediately. Describe the required inputs, units and outcomes and explain where existing operations fall short.

Change SDK source only when the user authorizes work in its repository. Follow that repository's instructions there. Migrate affected production consumers and verify results and findings in the original production against the repaired package. If the repair is outside scope, report the dependency and continue independent work.

## Compiler

Submit declarations to an `AutoMovieCompiler` session from `@automovie/compiler`. Request results through its `model`, `parts`, `environment`, `staging`, `motion` and `film` facades. Close the session after use.

Start with the sampled motion the scene needs. Request a result only when an output, effect or check uses it. Read `success` before taking measurements. Keep errors and warnings in their reported order, beside the picture when available.

Apply the [human subject safeguards](../visual-debugging/capture.md#human-subjects) to every view, including partial results. Keep nonvisual findings and report omitted views as unverified.

- After a failed `parts.stage` or `parts.scene`, draw only permitted views of its `motion` if present and take no verdict from the null value.
- After `parts.prepare`, `parts.passage` or `parts.appearance` fails, draw permitted views of any partial value. Skip drawing when no value remains.

Repair the findings before delivery. Never approve delivery from a failed result.

## Media exchange

Read input bytes and publish files in the production. Import decoders such as `AutoMovieIngestAudio` and the writer `AutoMovieExport` from `@automovie/exchange`.
