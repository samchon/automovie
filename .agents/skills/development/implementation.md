# Implementation

## Design

Design AutoMovie as an animator. Trace the [visible performance](../optimization/work.md#animation) through the original callers before changing an engine. Keep the compiler responsible for planning and the engines responsible for their general operations.

Look for an existing operation before writing one. Choose methods under [optimization](../optimization/SKILL.md).

Compute each quantity at one owner from its inputs and governing declaration or law. Read it there. Never duplicate another package's solver, query engine, decoder or drawing pipeline.

Never hardcode results, special-case motions, archetypes, scenes, assets or fixtures, or substitute trial values for a method. Reject constants or tables that reproduce one body, even after a move or rename.

Give each parameter a meaning, unit and range or derive it from such parameters by a rule valid for every body. Add public options only for existing uses.

Never replace or wrap a global, a prototype or another module's method at run time. Change it at its owner.

## Determinism

- Square a value by multiplying it by itself; never use `**`.
- Compute other powers and transcendentals through `AutoMovieGeometryMath` (or `binary64Operations` inside `@automovie/geometry`), never host `Math` methods. Allow `Math.sqrt`.

Limit Node built-ins in shipped package code to CLI, Host and Evidence. Apply this restriction to static and dynamic imports, `process.getBuiltinModule` and lookups through `globalThis`. Inject host functions from the caller elsewhere. Allow Node built-ins in unshipped tests and scripts in any package.

## Inputs

Trust SDK callers' declared types without rechecking shapes. Decode external bytes, text and numbers by their grammar. Check only required domain conditions the types cannot express, once at the operation needing them, as soon as their inputs exist.

- Never test for `NaN` or finiteness, even at an external boundary. Never use `Number.isFinite`, `Number.isNaN` or negated order checks such as `!(value < limit)`. Accept infinity as a limit value.
- Derive each numerical bound.
- Express acceptance as a positive condition that overflow cannot pass.
- When local arithmetic or a numeric conversion can overflow, compare with `Infinity` or call `overflowsBinary64` before combining opposite infinities. Note the check in a one-line comment.
- Write infinity to JSON only through the format's documented encoding.

## Legacy forms

Replace old forms and migrate readers in the same change under the [workflow](workflow.md), even when that breaks a public API unless the package requires compatibility. Keep no legacy, deprecated or compatibility aliases or adapters. Never classify data that productions have already stored as legacy.

Remove obsolete production files with their implementation and obsolete tests and fixtures with the test changes. During verification, inspect the list from `pnpm unused <package...>`. Use `--apply` in the correction batch only if every removal is authorized, in scope and due in the current step. For a mixed list, remove eligible files separately in their respective steps.
