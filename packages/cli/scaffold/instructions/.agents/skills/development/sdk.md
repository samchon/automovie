# Installed SDK

<!-- @reference Published package.json exports["."].types in @automovie/archetypes, @automovie/motions and @automovie/interface. -->

Resolve the package from the consuming production. Open the root `.d.ts` named by `exports["."].types` or `types` in its installed `package.json`. Follow re-exports to the declaration and its JSDoc.

Compare candidate inputs, units, frames, ranges, defaults and refusals with the scene. For example, check `AutoMovieArchetypeBox.create` for handle sites and `AutoMovieMotionHumanHandling.pickUp` for the grip the action needs.

Import named values and types from package roots only. Never import SDK files through `src`, `lib` or `internal`. If the root lacks a required operation or contract, report it to the package owner.

## Media exchange

<!-- @reference @automovie/exchange package exports, AutoMovieIngestAudio.decodeAsset and AutoMovieExport.admit. -->

Import decoders such as `AutoMovieIngestAudio` and the writer `AutoMovieExport` from `@automovie/exchange`. The production reads input bytes and publishes output files. Inspect the conversion report before delivering a glTF or GLB asset.

When upgrading from `@automovie/ingest`, change the package name in imports and dependencies. Keep the decoder names. With an `automovie` catalog, add the matching `@automovie/exchange` entry in `pnpm-workspace.yaml` and use `"@automovie/exchange": "catalog:automovie"` in each consuming production. Remove the old entry only after all members migrate. Run `pnpm install` at the workspace root.
