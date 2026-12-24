# Comments

Follow the [writing rules](../prompting/documentation.md). Use typia JSDoc tags for each field constraint they can express exactly. Check the tag's meaning against the installed version.

| Constraint | Tags |
| --- | --- |
| Numeric representation or step | `@type`, `@multipleOf` |
| String length in Unicode code points | `@length`, `@minLength`, `@maxLength` |
| String syntax | `@format` or `@pattern` |
| Array size or uniqueness | `@items`, `@minItems`, `@maxItems`, `@uniqueItems` |

Use `@type uint32` only for an unsigned 32-bit integer. Enforce the [domain conditions](implementation.md#inputs) in the operation that owns them.

Open with one short line. After a blank line, detail only what the name, type and signature leave unsaid.

Explain the derivation and limits of non-obvious calculations, including units, frames, clocks, constants and tolerances. Distinguish measurements, fitted values and conventions. Document effects, defaults and failures that change how callers use the operation.

Private declarations take the same form.

## Numeric bounds in JSDoc

After a blank line in the field's JSDoc, put each fixed numeric bound on its own line. Use `@minimum` and `@maximum` for inclusive endpoints or `@exclusiveMinimum` and `@exclusiveMaximum` for exclusive ones. Follow each tag with its value. Omit unbounded endpoints.

Keep units, finiteness, sentinel meanings and relationships between fields in prose. Omit duplicate interval notation. Verify each endpoint against the contract and its consumers. A type, example, default or measured range alone establishes no bound.
