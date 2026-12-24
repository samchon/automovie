# Comments

Follow the [writing rules](../prompting/documentation.md). Private declarations take the same form as public ones.

Open with one short line. After a blank line, detail only what the name, type and signature leave unsaid.

Explain the derivation and limits of non-obvious calculations, including units, frames, clocks, constants and tolerances. Distinguish measurements, fitted values and conventions. Document effects, defaults and failures that change how callers use the operation.

## Constraint tags

Use typia JSDoc tags for each field constraint they can express exactly. Check the tag's meaning against the installed version.

| Constraint | Tags |
| --- | --- |
| Numeric representation or step | `@type`, `@multipleOf` |
| String length in Unicode code points | `@length`, `@minLength`, `@maxLength` |
| String syntax | `@format` or `@pattern` |
| Array size or uniqueness | `@items`, `@minItems`, `@maxItems`, `@uniqueItems` |
| Inclusive numeric bound | `@minimum`, `@maximum` |
| Exclusive numeric bound | `@exclusiveMinimum`, `@exclusiveMaximum` |

Use `@type uint32` only for an unsigned 32-bit integer. Enforce the [domain conditions](implementation.md#inputs) in the operation that owns them.

### Numeric bounds

After a blank line in the field's JSDoc, put each fixed numeric bound on its own line as its tag followed by its value. Omit unbounded endpoints and duplicate interval notation. Keep units, finiteness, sentinel meanings and relationships between fields in prose.

Verify each endpoint against the contract and its consumers. A type, example, default or measured range alone establishes no bound.
