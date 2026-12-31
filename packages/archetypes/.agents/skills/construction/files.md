# Package files

Group public declarations and parameter types by purpose under `src/primitives/` or `src/templates/`. Put private helpers and data under `src/internal/`.

| Declaration | Public directory | Implementation directory | Name by |
| --- | --- | --- | --- |
| Primitive | `src/primitives/` | `src/internal/primitives/` | Reusable building block |
| Template | `src/templates/` | `src/internal/templates/` | Parameterized composition or subject |

Export only `./primitives` and `./templates` from `src/index.ts`. Keep concrete instances in production source.

## Dependencies

In shipped code, restrict package imports to `@automovie/interface`. Keep product packages independent of Archetypes.

Keep the place declaration package out of this package's manifest, types, tests and examples. Bind things to places through shared interface types.

## Primitive and template bodies

Delegate each public function in `src/primitives/` and `src/templates/` to one implementation file under `src/internal/primitives/` or `src/internal/templates/`, respectively.

In primitive bodies, use only helpers in that primitive's own internal directory, shared interface types and other public primitives without cycles.

In template bodies, use only helpers in that template's own internal directory, shared interface types, public primitives and other public templates without cycles.

Never call another builder's private implementation, even in the same directory or when it only forwards fields. Promote reusable building blocks to public primitives and reusable compositions to public templates before reusing them.
