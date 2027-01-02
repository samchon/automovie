# Evidence scope

Require statements only for Archetypes, Environments, Geometry, Kinematics, Motions and Physics. Use each package's `evidence.config.ts` to select its public operations and clauses.

Follow the [workflow](../../../../.agents/skills/development/workflow.md) for repairs and record changes. Fix unmet behavior in production at its cause through every affected consumer; never substitute a record change for a repair.

Before changing or reviewing an operation, locate its definition and identify its clauses from the package's `evidence.config.ts` and `.agents/skills/contracts/`. Change clauses only on the user's order. Never narrow discovery, add `@evidenceExclude`, exclude operations or omit failures to pass.

## Record a contract review

Keep statements and their reviews only in `predicate/<path>.md` mirroring the defining `src/<path>.ts`. Move or delete them with the declaration. Write one `# src/<path>.ts#symbol` per selected function or method, qualifying members as `Namespace.function`. Account for re-exports and forwarding at the definition.

Answer each selected heading once under `## @evidence .agents/skills/contracts/<page>.md#anchor`. Use the skill only to identify the requirement. Never cite it as proof. Report missing source files, contract pages, mirrors, owners or answers as structural defects. Keep the affected claims open until the responsible owner restores the required structure.

Trace each control through aliases, helpers, registrations, callbacks and fallbacks to the result and its consumers. Cite the production source paths and symbols that establish each step. Explain how the operation composes its result and meets or violates the clause. Report every untraced path.

For animation claims, trace authored timing, curves, target frames and attachments to the sampled output. Include arbitrary seeks and unsupported targets. A declaration alone cannot establish that playback reaches a target.

Base every item and answer solely on the implementation. Keep tests, their citations, coverage, run results and CI status out of clauses, answers and reviews. Their presence or absence never determines satisfaction.

## Judge each answer

End each answer with one standalone status line. Use `- satisfied: true` only when the source establishes every applicable requirement, including the behavior of helpers and consumers. Use `- satisfied: false` for missing or defective behavior, missed savings or an implementation path whose compliance remains unresolved. Justify each inapplicable requirement from the operation's inputs and responsibilities.

Record known implementation gaps before repairs. For every false answer, give the counterexample or unresolved path, cause, owner and repair. Mark unconfirmed causes as unconfirmed. Never copy or generate answers or treat a statement or structural check as proof of behavior.

## Proof revision

Reassess each affected answer against the current source whenever a clause, implementation, dependency or consumer changes. Reopen any answer whose reasoning no longer applies.

Keep verification separate from predicate judgments. Require independent review of the completed implementation, its consumers and the reasoning for each clause. Require the full relevant unit suites in CI and all affected consumer checks to pass on the same revision. Reject skipped, unfinished or failing checks as proof. Carry behavioral proof forward only when both conditions hold.

- The entire diff from the verified commit, including uncommitted work, changes only the record of results and statuses.
- Every input to the behavioral checks is identical, including clauses, selection, implementation, dependencies, callers, tests, fixtures, configuration and execution conditions.

Otherwise repeat verification. Keep commit hashes and run identifiers out of evidence statements.

Check the updated records on the final revision, inspecting every page of `pnpm evidence` with `--page`. Complete contract work only when every operation in scope meets its package's clauses, every in-scope answer truthfully ends with `- satisfied: true` and the [evidence workflow](../../../../.github/workflows/evidence.yml) and all required checks pass on that revision. Never credit a prior run as a final check or waive a failing gate.
