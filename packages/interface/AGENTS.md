# Interface

`@automovie/interface` owns the type-only contracts that cross package boundaries: the authoring AST, shared data contracts, findings and shared query registration and read types.

| Task | Skill |
| --- | --- |
| Decide whether a type, variant or field belongs here, design declarations or extend registries | [Types](.agents/skills/types/SKILL.md) |
| Name `IAutoMovie<Name>` contracts and `AutoMovie<Name>` tags | [Public declarations](.agents/skills/types/ownership.md#public-declarations) |
| Specify units, frames, clocks, demand, identity, joins, missing values or prepared reads | [Domains](.agents/skills/domains/SKILL.md) |
| Define partial results, corrections, causes, proofs or verdicts | [Findings](.agents/skills/findings/SKILL.md) |
| Trace a changed field through its producers and readers | [Verify the contract](.agents/skills/domains/verification.md) |
