# Installed SDK

<!-- @reference Production and workspace manifests and published package.json exports in @automovie/archetypes, @automovie/motions and @automovie/interface. -->

Resolve SDK packages beside the production's `PROJECT.md`. In a workspace, the root holds the instructions but the member declares the SDK dependencies. Use the package guide and declarations from the same installation.

Open the `.d.ts` that the installed `package.json` names under `exports["."].types` or `types`, or under a published subpath such as `exports["./environments"].types`. Follow re-exports to the declaration and its JSDoc. Check units, frames, limits, defaults and refusals.

Import named values and types only from the package root or a subpath its `exports` lists. Never import SDK files through `src`, `lib` or `internal`. If no published entry has a required operation or contract, report it to the package owner.

## Media exchange

<!-- @reference @automovie/exchange package exports, AutoMovieIngestAudio.decodeAsset and AutoMovieExport.admit. -->

Read input bytes and publish files in the production. Import decoders such as `AutoMovieIngestAudio` and the writer `AutoMovieExport` from `@automovie/exchange`. Inspect the conversion report before delivering a glTF or GLB asset.
