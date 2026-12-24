# Implementation

## Design and implementation

Trace each option to a supported use. Represent valid states explicitly and establish remaining invariants at the input boundary. Keep fixture choices and test instrumentation outside public interfaces.

Compute each quantity at one owner and read it from there. Derive each value from its inputs by the owning law. Never hardcode a result or special-case a particular scene, asset or input.

Give each parameter a meaning, a unit and a range, or derive it from such parameters by a rule that holds for every body. A constant stays hardcoded after it is moved or renamed, and so does a table that reproduces one body. Never try one value after another in place of a method.

Never replace or wrap a global, a prototype or a method another module owns at run time. Change it at its owner.

Identify who releases resources after completion, failure, cancellation or transfer.

Keep a preallocated scratch buffer across calls only if no call reads a value another left in it and no reference to it escapes. Guard each use against re-entry, give a nested call its own buffer and release the guard in `finally`.

## Legacy forms

Keep no legacy, deprecated or compatibility form. Replace an old form and migrate its readers in the same change. A form whose readers this repository cannot migrate, such as a production's external data and the public API it calls, is not a legacy form.

After removing callers, delete the files they leave unused in the same change, with `pnpm unused <package...> --apply` for packages.

## Inputs

Trust SDK callers' declared types and shapes. Never repeat shape checks in declarations, consumers or internal calls. Narrow unions and select integer-specific calculations when the algorithm distinguishes integers. Decode external bytes, text and numbers by their grammar.

Check only the domain conditions that the algorithm needs and the types cannot express, as soon as the required data exists. Accept an infinite input as a limit value and preserve documented sentinels, such as infinite search bounds.

- Establish required numerical bounds once at the owning operation by derivation, including rounding.
- Never test an input for `NaN` or finiteness, at an external boundary included. Use no `Number.isFinite`, `isFinite`, `Number.isNaN` or `isNaN`, and no negated range test such as `!(x > 0)`.
- Write each acceptance as a plain test that must hold, such as `error <= limit`, so an overflowed result fails it.
- Where the operation's own arithmetic can overflow, test the result with `x === Infinity`, `Math.abs(x) === Infinity` or `overflowsBinary64`, with a one-line comment that it detects the operation's own overflow. Test each operation before opposite infinities can meet.
- Test a converted component for the conversion's own overflow before publishing it, such as a glTF `FLOAT` value that rounds to `Infinity`. Include rounding in the error budget.
- Write an infinite value to JSON only through the format's documented encoding, since JSON has no infinity.

## Algorithms

Follow [compiler ownership](../project/SKILL.md#compiler-ownership). Search for an existing operation before writing a helper. Choose its method under [optimization](../optimization/SKILL.md).

Use the owning compiler service's documented tolerance and iteration budget. Preserve units and error bounds when moving a numerical operation.

Copy, port or learn from an outside implementation under the [foreign source](foreign-source.md) rules.
