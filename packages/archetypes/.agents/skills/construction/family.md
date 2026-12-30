# Write a family

Define a family by what every variant must fit, bear or let turn. Specify the dimensions and variants accepted by its [template](composition.md#write-a-preset), [garment cut](../garments/composition.md) or [direct model declaration](files.md).

Keep unrelated objects and coverings in separate families even when they share profiles, panels or fasteners.

Compose an unlisted object or covering from public primitives in the production. Add a family or variant to the package only when existing compositions cannot express a requirement.

Declare the [assembly](assembly.md), [physical inputs](materials.md) and [contact sites](sites.md). Choose [visual detail](detail.md) for parts or whole models.

Follow the [package layout](files.md) for reusable families. Keep production declarations in the production's source.

## Dimensions

Define each measure by its landmarks, path, units and reference pose. Publish reference figures and option tables. Treat an angle of use as a pose.

Publish the range for each size drawn from a seed when omitted. Never cap an explicit positive size by that range, a norm or a maker's limits.

Constrain only the options that require a shape limit, such as a bore inside a wall. Draw coupled sizes together. Preserve unrelated draws when fixing one size.

Define a dependent size by its inputs and a relation supported by measurements or sources across the family. Without that support, expose the ratio. Keep the specimen's value in its preset or, for an untemplated subject, in its own declaration.

Use bounded, flat symbolic expressions and closed forms. Avoid exponential expansion from nested iterations.

Never branch on whether a size is a number. Check [equivalent inputs](../verification/declarations.md#vary-one-input).

### Conditional parts

Declare a size-dependent choice when a member exists only at some sizes. Use `when` for one conditional row and mutually exclusive `variants` for alternatives such as a hinge or a fixed join.

Let the compiler remove dependents of an absent row without repeating the condition. Report a [missing capability](principle.md#missing-capabilities) if the contract cannot express that choice.
