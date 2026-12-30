# Evidence scope

Require statements only for the packages selected by the [contract check](../../../src/internal/workspace/evidenceContracts.test.ts).

Follow the [workflow](../../../../.agents/skills/development/workflow.md) for repairs and record changes. During research or inspection alone, report gaps and missing proof without editing files. When repairs are in scope, fix unmet behavior in production at its cause and through the full public call path to every affected consumer. Never substitute a record change for a repair.

Before changing or reviewing an operation, locate its definition and identify its clauses from the package's `evidence.config.ts`. Change clauses only on the user's order. Never narrow discovery, exclude operations or omit failures to pass.

- For Archetypes, check models, primitives (including `models/core/`) and templates against their respective pages. Audit the catalog separately.
- For Environments, answer `#api-composition` for both primitives and templates.
- For Motions, answer `#no-hidden-calculation` on the appropriate page. Independently check final position, rotation and size against the [spatial error limits](../../../../.agents/skills/optimization/spatial-error.md).
- For Geometry, Kinematics and Physics, answer every selected heading in the package's `clauses.md`, including each required optimization category.

## Record a contract review

Keep statements and their reviews only in `predicate/<path>.md` mirroring the defining `src/<path>.ts`. Move or delete them with the declaration. Write one `# src/<path>.ts#symbol` per selected function or method, qualifying members as in `Namespace.function`. Account for re-exports and forwarding at the definition.

Answer each selected heading once under `## @evidence .agents/skills/contracts/<page>.md#anchor`. Use the skill only to identify the requirement. Never cite it as proof. Report missing source files, contract pages, mirrors, owners or answers as structural defects. Keep the affected claims open until the responsible owner restores the required structure.

Trace each control through aliases, helpers, registrations, callbacks and fallbacks to the result and its consumers. Cite the source paths and symbols that establish each step. Explain how the operation composes its result and meets or violates the clause. Report every untraced path.

During test authoring, reconcile citations with the written tests, including migrated test callers and fixtures. Cite each public unit case by its actual file and exact title, as in `src/path.test.ts#case title` or `packages/member/src/path.test.ts#case title`. For generated cases, cite the file and identify the case and inputs in prose.

Read the assertions and explain which broken promise each would detect. Check citations even in false answers. Name proposed or missing cases explicitly as gaps.

## Judge each answer

Describe progress in prose. End each answer with one status on its own line.

| What the sources and results establish | Status |
| --- | --- |
| Required behavior is missing or defective, or a saving was missed. | `- satisfied: false` |
| The implementation is present but some required cases are unwritten. | `- satisfied: false` |
| Written tests cover the promise but verification failed or remains incomplete. | `- satisfied: false` |
| Independent review and the [required checks](#proof-revision) verify every applicable control. | `- satisfied: true` |

Report each gap as soon as it appears. When evidence edits are in scope, record known gaps at the start of implementation and new findings after collecting the whole round, before repairs. Keep answers false while proof is pending. Give the counterexample or missing proof, cause, owner and repair. Identify unconfirmed causes as such. Distinguish observed results from expectations and name each outstanding test, consumer check or review. Never copy answers or infer compliance from the checker accepting their structure.

## Proof revision

Require independent review of the completed implementation, its consumers and the proof for each clause. On the same revision, require the full relevant unit suites to pass in CI and all checks of every affected consumer to pass. Reject skipped, unfinished or failing checks as proof.

Record the cases and observed results in the predicate answers. Keep commit hashes and run identifiers out of evidence statements. Identify the exact commit, covered uncommitted changes and check runs only in the separate verification report, including for any proof carried forward.

Set proven answers to true only after verification. Carry behavioral proof forward only when both conditions hold.

- The entire diff from the tested commit, including uncommitted work, changes only the record of those results and statuses.
- Every input to the behavioral checks is identical, including clauses, selection, implementation, dependencies, callers, tests, fixtures, configuration and execution conditions.

Otherwise repeat verification. Recheck affected answers whenever a caller changes, even if the producer is unchanged.

Check the updated records on the final revision. Inspect every page of `pnpm evidence` with `--page`. Complete the contract work only when every selected operation meets its package's clauses, every answer truthfully ends with `- satisfied: true` and all required checks pass on that final revision, including the [evidence workflow](../../../../.github/workflows/evidence.yml), full relevant suites and affected consumer checks. Never credit a prior run as a final check or waive a failing gate. Reopen any answer whose proof fails or no longer applies.
