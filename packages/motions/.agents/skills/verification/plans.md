# Declaration review

## Expose the work

Judge each primitive or template by the choices it leaves to the compiler.

- Identify the distinct outcome and the case that requires it. Compare the result with the closest existing composition. Challenge redundant operations and options that change no observable behavior.
- Trace every helper. Shipped declarations may use interface types, declaration builders, other declarations and authored data. They must build without a compiler instance, database, world state or live reader.
- Apply the [arithmetic and ownership test](../action-design/principle.md#recognize-a-hidden-calculation) to expressions, including those with only authored operands.
- Change one target, contact, freedom or instant. Only the fields that express that choice may change. Resolve the declaration through the public SDK in the test and check the intended outcome independently.
- Inspect the returned tree for functions, prepared results and hidden context. Each derived value must have an owning compiler operation.
