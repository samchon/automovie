---
name: contracts
description: Defines what a kinematics service must prove beyond the contract all engine services share.
---

# Kinematics contracts

Prove each service and public function under the [shared contract](../../../../../.agents/skills/contracts/SKILL.md). In the statement, also show what each clause means in this package:

- [No subject knowledge](../../../../../.agents/skills/contracts/clauses.md#no-subject-knowledge): each pass, constant and table passes the [generality test](../compiler/declarations.md#test-a-pass-for-generality).
- [Named method](../../../../../.agents/skills/contracts/clauses.md#named-method): pose accuracies and balance margins are the [pose tolerances](../solving/tolerances.md), each used only for the bodies it holds for.
- [Promise on unrelated rigs](../../../../../.agents/skills/contracts/clauses.md#promise-on-unrelated-rigs): the tests make the [independent checks](../verification/SKILL.md#independent-correctness) that apply to the service.
