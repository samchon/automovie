# Implementation

## Design

Search for an existing operation before writing a new one, and choose the method under [optimization](../optimization/SKILL.md).

Compute each quantity at one owner, from its inputs and by the declaration or law that governs it, and read it from there. Never hardcode a result, special-case a motion, archetype, scene, asset or fixture, or try one value after another in place of a method. A constant stays hardcoded after it is moved or renamed, and so does a table that reproduces one body.

Give each parameter a meaning, a unit and a range, or derive it from such parameters by a rule that holds for every body. Add a public option only for a use that exists.

Never replace or wrap a global, a prototype or another module's method at run time. Change it at its owner.

## Determinism

Square a value by multiplying it by itself. Never use `**`. Compute other powers and transcendentals through `AutoMovieGeometryMath` (or `binary64Operations` inside `@automovie/geometry`). Never use host implementations such as `Math.sin`, `Math.cos`, `Math.atan2`, `Math.hypot` and `Math.pow`, which can differ across platforms. `Math.sqrt` is IEEE-754 exact and allowed.

## Inputs

Trust the declared types of SDK callers and never check their shapes again. Decode external bytes, text and numbers by their grammar. Check only a domain condition that the algorithm needs and the types cannot express, once, at the operation that needs it and as soon as its data exists.

- Never test for `NaN` or finiteness, even at an external boundary. That rules out `Number.isFinite`, `Number.isNaN` and a negated test such as `!(x > 0)`. Accept infinity as a limit value, such as an open search bound.
- Derive each numerical bound.
- Write each acceptance as a test that must hold, such as `error <= limit`, so an overflowed result fails it.
- Where the operation's own arithmetic or conversion can overflow, such as to a glTF `FLOAT`, compare the result with `Infinity` or call `overflowsBinary64`, before opposite infinities can meet. Say in a one-line comment that it detects this overflow.
- Write infinity to JSON only through the format's documented encoding.

## Legacy forms

Replace an old form and migrate its readers in one change. Keep no legacy, deprecated or compatibility form. A form whose readers this repository cannot migrate, such as a production's external data and the public API it calls, is not a legacy form.

Delete the files left unused in the same change, with `pnpm unused <package...> --apply` for packages.
