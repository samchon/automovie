# Basis

Record the basis and calculation beside each law and parameter preset in the implementation. Apply the [license and reference rules](../../../../../.agents/skills/development/foreign-source.md) to original studies, data and implementations. Never use a skill as evidence.

| Basis | Use when | Record |
| --- | --- | --- |
| `Source` | A published measurement, equation or open-source model supplies the value | Source name and link |
| `Derived` | Closed-form geometry determines the value without a free coefficient | Inputs or neighboring surfaces used |
| `Own` | The measurement was taken in-house | Anatomical definition and measurement sweep |
| `ESTIMATE` | Inspection or bounded trials supply a value missing for the target body, including adaptations from a different population | Formula, role, bounds and limitation |

Use a measurement of one body only for that body's parameters. Never infer relations between bodies from it.

Keep the law available even without a published source.

Define the relation and bounds before estimating coefficients. Reserve new trials and firsthand inspection for authorized verification.

Follow the [prescribed method rules](../../../../../.agents/skills/development/workflow.md#prescribed-methods). Within delegated choices, replace the relation if no bounded value works across the parameter ranges. Otherwise replace a law only when measurements show improvement or the law stores one body's values.
