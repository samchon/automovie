# Implementation

## Design

Look for an existing operation before writing one. Choose methods under [optimization](../optimization/SKILL.md).

Compute each quantity at one owner from its inputs and governing declaration or law. Read it there. Never duplicate another package's solver, query engine, decoder or drawing pipeline.

Never hardcode results, special-case motions, archetypes, scenes, assets or fixtures, or substitute trial values for a method. A constant or table reproducing one body remains hardcoded after a move or rename.

Give each parameter a meaning, unit and range or derive it from such parameters by a rule valid for every body. Add public options only for existing uses.

Never replace or wrap a global, a prototype or another module's method at run time. Change it at its owner.

## Determinism

- Square a value by multiplying it by itself. Never use `**`.
- Compute other powers and transcendentals through `AutoMovieGeometryMath` or, inside `@automovie/geometry`, `binary64Operations`.
- Avoid platform-dependent results. Never use host implementations such as `Math.sin`, `Math.cos`, `Math.atan2`, `Math.hypot` and `Math.pow`. You may use `Math.sqrt` because it rounds the square root as IEEE 754 specifies.

Where a package forbids `node:` imports in shipped source, never reach Node built-ins through `process.getBuiltinModule`, `globalThis` or dynamic lookup. Inject host-accelerated functions from the caller instead.

## Inputs

Trust SDK callers' declared types without rechecking shapes. Decode external bytes, text and numbers by their grammar. Check only required domain conditions the types cannot express, once at the operation needing them, as soon as their inputs exist.

- Never test for `NaN` or finiteness, even at an external boundary. That rules out `Number.isFinite`, `Number.isNaN` and a negated test such as `!(x > 0)`. Accept infinity as a limit value, such as an open search bound.
- Derive each numerical bound.
- Express acceptance as a condition that must hold, such as `error <= limit`. Ensure overflow cannot pass it.
- When local arithmetic or a conversion such as glTF `FLOAT` can overflow, compare the result with `Infinity` or call `overflowsBinary64` before combining opposite infinities. Explain the overflow check in a one-line comment.
- Write infinity to JSON only through the format's documented encoding.

## Legacy forms

Replace old forms and migrate readers together, even when that breaks a public API. Keep no legacy, deprecated or compatibility forms, such as an alias or adapter for an older caller. Never classify data that productions have already stored as legacy.

Delete the files left unused in the same change, with `pnpm unused <package...> --apply` for packages.
