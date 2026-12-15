# Installed SDK

<!-- @reference Published package.json exports["."].types in @automovie/archetypes, @automovie/motions and @automovie/interface. -->

Resolve the package from the consuming production. Open the root `.d.ts` named by `exports["."].types` or `types` in its installed `package.json`. Follow re-exports to the declaration and its JSDoc.

Compare candidate inputs, units, frames, ranges, defaults and refusals with the scene. For example, check `AutoMovieArchetypeBox.create` for handle sites and `AutoMovieMotionHumanHandling.pickUp` for the grip the action needs.

Import named values and types from package roots only. Never import SDK files through `src`, `lib` or `internal`. If the root lacks a required operation or contract, report it to the package owner.
