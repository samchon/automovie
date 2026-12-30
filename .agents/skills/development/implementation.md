# Implementation

## Design

Look for an existing operation before writing one. Choose methods under [optimization](../optimization/SKILL.md).

Compute each quantity at one owner from its inputs and governing declaration or law. Read it there. Never duplicate another package's solver, query engine, decoder or drawing pipeline.

Never hardcode results, special-case motions, archetypes, scenes, assets or fixtures, or substitute trial values for a method. Reject constants or tables that reproduce one body, even after a move or rename.

Give each parameter a meaning, unit and range or derive it from such parameters by a rule valid for every body. Add public options only for existing uses.

Never replace or wrap a global, a prototype or another module's method at run time. Change it at its owner.

## Determinism

- Square a value by multiplying it by itself. Never use `**`.
- Compute other powers and transcendentals through `AutoMovieGeometryMath` or, inside `@automovie/geometry`, `binary64Operations`.
- Avoid platform-dependent results. Never use host implementations such as `Math.sin`, `Math.cos`, `Math.atan2`, `Math.hypot` and `Math.pow`. Allow `Math.sqrt`.

Limit Node built-ins in shipped package code to CLI, Host and Evidence. Apply this restriction to static and dynamic imports, `process.getBuiltinModule` and lookups through `globalThis`. Inject host functions from the caller elsewhere. Allow Node built-ins in unshipped tests and scripts in any package.

## Inputs

Trust SDK callers' declared types without rechecking shapes. Decode external bytes, text and numbers by their grammar. Check only required domain conditions the types cannot express, once at the operation needing them, as soon as their inputs exist.

- Never test for `NaN` or finiteness, even at an external boundary. Never use `Number.isFinite`, `Number.isNaN` or negated tests such as `!(x > 0)`. Accept infinity as a limit value, such as an open search bound.
- Derive each numerical bound.
- Express acceptance as a condition that must hold, such as `error <= limit`. Ensure overflow cannot pass it.
- When local arithmetic or a conversion such as glTF `FLOAT` can overflow, compare the result with `Infinity` or call `overflowsBinary64` before combining opposite infinities. Explain the overflow check in a one-line code comment.
- Write infinity to JSON only through the format's documented encoding.

## Legacy forms

Replace old forms and migrate readers in the same change under the [workflow](workflow.md), even when that breaks a public API. Keep no legacy, deprecated or compatibility forms, such as an alias or adapter for an older caller. Never classify data that productions have already stored as legacy.

Remove obsolete production files with their implementation and obsolete tests and fixtures with the test changes. During verification, inspect the list from `pnpm unused <package...>`. Use `--apply` in the correction batch only if every removal is authorized, in scope and due in the current step. For a mixed list, remove eligible files separately in their respective steps.
