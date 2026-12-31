# Contract ownership

Keep a type used by one package in that package. Keep source here type-only and free of runtime dependencies, leaving the executable SDK, database, sessions and stores to `@automovie/compiler`.

## Public declarations

- Name public contracts and their files `IAutoMovie<Name>` and tags `AutoMovie<Name>`, omitting the package name.
- Preserve existing `kind` discriminants. Use `type` for new variant tags, including distinctions within the same `success` branch.
- Keep downstream error types out of lower-layer contracts.
- Never extend or expose an unexported type from `src/internal/` in a public interface.
- Exclude untyped `object` fields and private diagnostic ledgers from published contracts.
