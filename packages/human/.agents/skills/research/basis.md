# Basis

Record the basis and calculation beside each law and parameter preset. Follow the [license and reference rules](../../../../../.agents/skills/development/foreign-source.md).

| Basis | Use when | Record |
| --- | --- | --- |
| `Source` | A published measurement, equation or open-source model supplies the value | Source name and link |
| `Derived` | Closed-form geometry determines the value without a free coefficient | Inputs or neighboring surfaces used |
| `Own` | The measurement was taken in-house | Anatomical definition and measurement sweep |
| `ESTIMATE` | Inspection or bounded trials supply a value missing for the target body, including adaptations from a different population | Formula, role, bounds and limitation |

Use a measurement of one body only for that body's parameters. It establishes no relation between bodies.

Keep the law available even without a published source.

Define the relation before estimating coefficients by inspection or bounded trials. Inspect the result firsthand.

Replace the relation if no bounded value works across the parameter ranges. Otherwise replace a law only when measurements show improvement or the law stores one body's values.
