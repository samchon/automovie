# Parameters and measures

Define a template by what every variant must fit, bear or let turn. Specify the dimensions, slots and variants accepted by its [template](composition.md#write-a-template) or [garment cut](../garments/composition.md).

Keep unrelated objects and coverings in separate templates even when they share profiles, panels or fasteners.

Compose an unlisted object or covering from public primitives in the production. Add a template or variant to the package only when existing compositions cannot express a requirement.

Declare the [assembly](assembly.md), [appearance and attachment](materials.md), [contact sites](sites.md) and [visual detail](detail.md).

Follow the [package layout](files.md) for reusable templates. Keep production declarations in the production's source.

## Dimensions

Define each measure by its landmarks, path, units and reference pose. Publish reference figures and option tables. Treat an angle of use as a pose.

Publish the range for each seeded default size. Never cap an explicit positive size by that range, a norm or a maker's limits.

Constrain only options that require a geometric limit. Draw coupled sizes together and preserve unrelated draws when fixing one size.

Define a dependent size from its inputs by a relation supported by measurements or sources across the template. Without that support, expose the ratio and keep specimen values in caller inputs or published reference tables.

Keep symbolic expressions flat and bounded without exponential nesting.

Never branch on whether a size is a number. Check [equivalent inputs](../verification/declarations.md#vary-one-input).

### Conditional parts

Use `enabled` for size-dependent membership, `when` for choice-gated rows and mutually exclusive `variants` for choice-gated alternative clauses.

Let the compiler remove dependents of an absent row without repeating the condition. Report a [missing capability](principle.md#missing-capabilities) if the contract cannot express the condition.
