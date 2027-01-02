# Interface

AutoMovie is an animator. Keep cross-package contracts type-only in `@automovie/interface`, covering the authoring AST, shared data contracts, findings and shared query registration and read types. Keep single-package types in their package. Leave the executable SDK, database, sessions and stores to `@automovie/compiler`.

Define [animation contracts](.agents/skills/types/rigs.md) for arbitrary-time sampling without a simulation mode.

| Task | Skill |
| --- | --- |
| Decide whether a type, variant or field belongs here, design declarations or extend registries | [Types](.agents/skills/types/SKILL.md) |
| Name public contracts and files `IAutoMovie<Name>` and tags `AutoMovie<Name>`, omitting the package name | [Public declarations](.agents/skills/types/ownership.md#public-declarations) |
| Specify units, frames, clocks, demand, identity, joins, missing values or prepared reads | [Domains](.agents/skills/domains/SKILL.md) |
| Define partial results, corrections, causes, proofs or verdicts | [Findings](.agents/skills/findings/SKILL.md) |
| Trace a changed field through its producers and readers | [Verify the contract](.agents/skills/domains/verification.md) |
