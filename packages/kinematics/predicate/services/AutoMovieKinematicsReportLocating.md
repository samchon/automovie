# src/services/AutoMovieKinematicsReportLocating.ts#AutoMovieKinematicsReportLocating.locate

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`locateReport` and `findDeclared` compare ids and read places in a source file. They branch on the containers of statements, a group, a cycle and a choice, and on no other kind of statement. No file of the call path reads a body.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The method is the lookup of a path in a tree: each id of the path is searched among the statements that the one before it holds. No number is compared and no tolerance exists. A report of another staging and a statement that is gone are refused with their names.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

No rig is read, so none can change the answer. `AutoMovieKinematicsReportLocating.test.ts` moves every line of a staging and compares all places, follows ids through a group, a cycle with two members and a choice with two groups, and expects a refusal for four paths that lead nowhere and for a report of another staging. The place expected of each statement is written in the test.

- satisfied: true
