# Contract ownership

Keep a type used by one package in that package.

Keep source type-only and free of runtime dependencies. The executable SDK, database, sessions and stores belong to `@automovie/compiler`.

## Public declarations

- Name contract files `IAutoMovie<Name>.ts` and tag files `AutoMovie<Name>.ts`. Omit the package name from both prefixes.
- Preserve existing `kind` discriminants. Use `type` for new variant tags, including distinctions within the same `success` branch.
- Keep downstream error types out of lower-layer contracts.
- Never extend or expose an unexported type from `src/internal/` in a public interface.
- Exclude untyped `object` fields and private diagnostic ledgers from published contracts.
