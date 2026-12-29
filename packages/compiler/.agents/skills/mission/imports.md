# SDK imports and exports

- Expose the entire SDK through `src/index.ts`. Never export package subpaths.
- Import implementation packages statically through their public roots in [dependency order](../../../../../.agents/skills/development/convention.md#layout).
- Import `@automovie/human` only to install its queries.
- Keep branches and rules naming a person, skin, wearer or dressing out of the SDK.
- In shipped source, never import a `node:` module or [access a Node built-in indirectly](../../../../../.agents/skills/development/implementation.md#determinism).
