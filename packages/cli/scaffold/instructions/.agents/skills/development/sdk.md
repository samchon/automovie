# Installed SDK

<!-- @reference Production and workspace manifests and published package.json exports["."].types in @automovie/archetypes, @automovie/motions and @automovie/interface. -->

Resolve SDK packages beside the production's `PROJECT.md`. In a workspace, the root holds the instructions but the member declares the SDK dependencies. Use the package guide and declarations from the same installation.

Open the root `.d.ts` named by `exports["."].types` or `types` in the installed `package.json`. Follow re-exports to the declaration and its JSDoc. Check units, frames, limits, defaults and refusals.

Import named values and types from package roots only. Never import SDK files through `src`, `lib` or `internal`. If the root lacks a required operation or contract, report it to the package owner.

## Media exchange

<!-- @reference @automovie/exchange package exports and its README upgrade section, AutoMovieIngestAudio.decodeAsset and AutoMovieExport.admit. -->

Read input bytes and publish files in the production. Import decoders such as `AutoMovieIngestAudio` and the writer `AutoMovieExport` from `@automovie/exchange`. Inspect the conversion report before delivering a glTF or GLB asset.

If a manifest or import still names `@automovie/ingest`, follow the upgrade in the installed `@automovie/exchange` README.
