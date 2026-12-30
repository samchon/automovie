# Package files

Group public declarations and parameter types by purpose. Put private helpers and data under `src/internal/`.

| Declaration | Directory | Name by |
| --- | --- | --- |
| Primitive | `src/primitives/` | Reusable result |
| Template | `src/templates/` | Relation between slots |
| Model | `src/models/` | Subject |

Keep a subject without a template in its model directory and document the missing relation.

## Dependencies

In shipped code, restrict package imports to `@automovie/interface`. Keep product packages independent of Archetypes.

Keep the place declaration package out of this package's manifest, types, tests and examples. Let the caller bind things to places through shared interface types.

## Primitive and template bodies

Have each public primitive or template function delegate to its implementation. Put one function per file under `src/internal/primitives/` or `src/internal/templates/`, respectively.

Use only helpers in the body's own directory, shared interface types, public primitives and core operations allowed by the composition check. Template bodies may also use public templates.

Exclude family builders and public subjects from primitives and templates, even through helpers, re-exports or aliases.

In every layer, including models, never call another builder's private implementation, even in the same directory or when it only forwards fields. Expose a reusable part through a public primitive and compose through that primitive.
