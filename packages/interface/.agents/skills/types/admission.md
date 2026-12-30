# Test a type

Never add a type, variant or field for a single motion, model or scene. Before implementing its consumers, establish the uses of each new or changed contract.

- For authored inputs, write declarations that use the proposed type, variant or field.
- For derived outputs, identify inputs that make the producer return the proposed result and describe how a reader uses it. Keep derived values out of authored declarations.

Reserve test authoring and execution for their respective [workflow steps](../../../../../.agents/skills/development/workflow.md).

Require all three conditions.

1. Changing only input values lets unrelated subjects use the same input contract or produce results under the same output contract.
2. The documentation defines it without naming an action, body part, body or kind of thing or place.
3. Every permitted combination with other types has exactly one meaning.

For the first condition, check every applicable row.

| Domain | Uses to compare |
| --- | --- |
| Motion | Two different actions and two bodies with different joint hierarchies |
| Part | Two unlike things |
| Space | Two unlike places |

If either of the first two conditions fails, declare the shared capability.

If the third fails, narrow the type until it excludes every ambiguous or meaningless combination.
