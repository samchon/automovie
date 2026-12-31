# File layout

Keep production declarations in the production's source. In this package, put parameter types beside their public function.

| Declaration | Public function | Implementation | Allowed declaration calls |
| --- | --- | --- | --- |
| Primitive | `src/primitives/` | `src/internal/primitives/` | Public primitives only |
| Template | `src/templates/` | `src/internal/templates/` | Public primitives and public templates |

Let each public function delegate to one implementation. Give each implementation its own file. Keep other private helpers and data under `src/internal/`.

Apply the call restrictions through helpers, re-exports and aliases. Never call another declaration's private implementation, even in the same directory or when it only maps fields. Extract shared behavior as a public primitive before reusing it.
