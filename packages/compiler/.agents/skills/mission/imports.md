# SDK imports and exports

- Expose the entire SDK through `src/index.ts`. Never export package subpaths.
- Import implementation packages statically through their public roots; keep [package layering](../../../../../.agents/skills/development/convention.md#layout).
- Import `@automovie/human` only to install its queries.
- Keep branches and rules naming a person, skin, wearer or dressing out of the SDK.
- Inject host checks from the caller; follow the [Node built-in limits](../../../../../.agents/skills/development/implementation.md#determinism).
