# Installed SDK

<!-- @reference Production and workspace manifests and published package.json exports in @automovie/archetypes, @automovie/motions, @automovie/compiler and @automovie/interface. The production starter's package.json and the catalogs AutoMovieCliScaffold.renderWorkspace writes. -->

Use packages from one installation resolved beside the production's `PROJECT.md`. Before importing a package, add it to the production's `package.json`. Use `catalog:automovie` for SDK packages and `catalog:` for other default-catalog entries in `pnpm-workspace.yaml`. Restore missing capture binaries with `pnpm exec playwright-core install ffmpeg chromium-headless-shell`.

## Declarations

Find declarations through each installed `package.json`'s `exports`, and follow their JSDoc for units, frames, limits, defaults and findings. Import only from published entries, never `src`, `lib` or `internal`. If no package offers a required operation, report it to the package owner and write no substitute.

## Compiler

<!-- @reference `AutoMovieCompiler` and its `model`, `parts`, `environment`, `staging`, `motion` and `film` facades in @automovie/compiler. -->

Submit declarations to an `AutoMovieCompiler` session from `@automovie/compiler`. Request results through its `model`, `parts`, `environment`, `staging`, `motion` and `film` facades. Close the session after use.

Request a result only when an output, effect or check uses it. Read `success` before taking measurements. For inspection, show the errors and warnings beside the picture in their reported order.

- A failed `stage` or `scene` has a null value. Draw its `motion` if present. It has no live handle for a verdict.
- After `prepare`, `passage` or `appearance` fails, draw the partial value if present. A null value leaves nothing to draw.

Repair the findings before delivery. No picture drawn from a failed result admits delivery.

## Media exchange

<!-- @reference @automovie/exchange package exports, AutoMovieIngestAudio.decodeAsset and AutoMovieExport.admit. -->

Read input bytes and publish files in the production. Import decoders such as `AutoMovieIngestAudio` and the writer `AutoMovieExport` from `@automovie/exchange`.
