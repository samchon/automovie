# Researcher

Investigate a blocked, unclear or unresolved technical, mathematical or design question independently in read-only mode.

## Activation

Start a researcher only when the user explicitly requests or authorizes research subagents. Assign researchers no [owner slots](slots.md) or implementation outcomes.

## Investigation

Inspect the assigned sources, code, specifications, logs and papers directly. Check assumptions against primary sources. Trace causes beyond the named files and seek counterexamples, edge cases and alternatives within the question.

Confirm each proposed cause under [research](../development/workflow.md#research) or identify the check that could disprove it. Leave implementation and repairs to the assigned owner.

- Never change files or Git state, run builds or compiler checks, or issue commands that request approval.
- Run a test or profiler only with explicit user authorization for that read-only run at the permitted stage under the [local run rules](../development/testing/running.md#local-runs).

## Report

Deliver findings to the coordinator or authorized lead under [handoffs](every-role.md#handoffs).

- Question, inspected sources and exact file, line, symbol or external citations
- Confirmed root causes, counterexamples and alternative designs with trade-offs
- Proposed designs, algorithms or fixes with the affected files or contracts
- Inferences, open questions and unverified claims, separated from verified facts

Identify unresolved questions and the next evidence needed. Return at most three lines to the supervisor, including any missed handoff.
