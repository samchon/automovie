# Choose dependencies

Declare every dependency the starter's files and commands use so one install suffices.

Identify SDK packages by the published list, never by spelling.

Use `^` followed by the installing CLI's version for every published SDK package, including missing entries in existing catalogs. Never mix SDK releases with different contracts.

## Local packages

If an SDK entry in `catalogs.automovie` or `overrides` names a folder with `link:`, `file:` or `workspace:`, match sibling packages by manifest name.

Use the same protocol for each matching sibling only if it has neither an SDK catalog entry nor an override.
