# Evidence scope

Require statements only for the packages selected by the [contract check](../../../src/internal/workspace/evidenceContracts.test.ts).

Follow the [workflow](../../../../.agents/skills/development/workflow.md) for repairs and record changes. Fix unmet behavior in production at its cause through every affected consumer; never substitute a record change for a repair.

Before changing or reviewing an operation, locate its definition and identify its clauses from the package's `evidence.config.ts` and `.agents/skills/contracts/`. Change clauses only on the user's order. Never narrow discovery, add `@evidenceExclude`, exclude operations or omit failures to pass.

## Record a contract review

Keep statements and their reviews only in `predicate/<path>.md` mirroring the defining `src/<path>.ts`. Move or delete them with the declaration. Write one `# src/<path>.ts#symbol` per selected function or method, qualifying members as `Namespace.function`. Account for re-exports and forwarding at the definition.

Answer each selected heading once under `## @evidence .agents/skills/contracts/<page>.md#anchor`. Use the skill only to identify the requirement. Never cite it as proof. Report missing source files, contract pages, mirrors, owners or answers as structural defects. Keep the affected claims open until the responsible owner restores the required structure.

Trace each control through aliases, helpers, registrations, callbacks and fallbacks to the result and its consumers. Cite the source paths and symbols that establish each step. Explain how the operation composes its result and meets or violates the clause. Report every untraced path.

During test authoring, reconcile citations with the written tests, migrated test callers and fixtures. Cite each public unit case as `src/path.test.ts#case title` or `packages/member/src/path.test.ts#case title`, or cite the file and identify the case and inputs in prose for generated cases. Read the assertions, explain which broken promise each detects, check citations even in false answers and name proposed or missing cases as gaps.

## Judge each answer

Describe progress in prose and end each answer with one standalone status line: `- satisfied: true` only after independent review and the [required checks](#proof-revision) verify every applicable control; otherwise `- satisfied: false` (for missing or defective behavior, missed savings, unwritten required cases, or failed or incomplete verification).

When evidence edits are in scope, record known gaps at the start of implementation and new findings after collecting the whole round, before repairs. For every false answer, give the counterexample or missing proof, cause, owner and repair, marking unconfirmed causes as unconfirmed, distinguishing observed results from expectations and naming each outstanding test, consumer check or review. Never copy or generate answers, or treat an evidence statement or passing structural check as fulfilled behavior or proof.

## Proof revision

Require independent review of the completed implementation, its consumers and the proof for each clause. On the same revision, require the full relevant unit suites to pass in CI and all checks of every affected consumer to pass. Reject skipped, unfinished or failing checks as proof.

Record the cases and observed results in the predicate answers. Keep commit hashes and run identifiers out of evidence statements.

Set proven answers to true only after verification. Carry behavioral proof forward only when both conditions hold.

- The entire diff from the tested commit, including uncommitted work, changes only the record of those results and statuses.
- Every input to the behavioral checks is identical, including clauses, selection, implementation, dependencies, callers, tests, fixtures, configuration and execution conditions.

Otherwise repeat verification. Recheck affected answers whenever a helper, producer or caller changes.

Check the updated records on the final revision, inspecting every page of `pnpm evidence` with `--page`. Complete contract work only when every operation in scope meets its package's clauses, every in-scope answer truthfully ends with `- satisfied: true` and the [evidence workflow](../../../../.github/workflows/evidence.yml) and all required checks pass on that revision. Never credit a prior run as a final check or waive a failing gate. Reopen any answer whose proof fails or no longer applies.
