# Installed SDK

<!-- @reference Production and workspace manifests and published package.json exports in @automovie/archetypes, @automovie/motions, @automovie/compiler and @automovie/interface. -->

Use the SDK packages, guides and declarations of one installation, resolved beside the production's `PROJECT.md`. In a workspace, the member declares the SDK dependencies.

## Packages

<!-- @reference The production starter's package.json and the catalogs AutoMovieCliScaffold.renderWorkspace writes. -->

Before first importing a package, add it to the `package.json` of the production that imports it. Use `catalog:automovie` for an SDK package and `catalog:` for any other the default catalog in `pnpm-workspace.yaml` offers. Restore a missing capture browser with `pnpm exec playwright-core install`.

## Declarations

Find each declaration through the `exports` of the installed `package.json` and follow its JSDoc for units, frames, limits, defaults and refusals. Import only from a published entry, never through `src`, `lib` or `internal`. If none has a required operation, report it to the package owner and write no substitute.

## Compiler

<!-- @reference `AutoMovieCompiler` and its `model`, `environment`, `motion` and `film` facades in @automovie/compiler. -->

Submit the production's declarations to an `AutoMovieCompiler` session from `@automovie/compiler`. Request results through its `model`, `environment`, `motion` and `film` facades. Close the session after use.

Read each result together with its findings. A result can come back imperfect, so a pose or picture alone proves no success. Look at what was drawn, then repair what each finding names. When no result comes back, supply what the finding says is missing.

Request a result only when an output, effect or check uses it. Request simulation only for the affected performers, parts and interval, and only the final rest when nothing else is read.

## Media exchange

<!-- @reference @automovie/exchange package exports, AutoMovieIngestAudio.decodeAsset and AutoMovieExport.admit. -->

Read input bytes and publish files in the production. Import decoders such as `AutoMovieIngestAudio` and the writer `AutoMovieExport` from `@automovie/exchange`.
