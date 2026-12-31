# Workflow

Apply this sequence across the whole mission and all owners, setting aside only a part that directly conflicts with an explicit user instruction. Use the applicable skills to determine what to produce and check.

Complete each applicable step across the full scope before starting the next. Advance without asking or waiting for approval.

1. [Research](#research) the assignment without changing anything.
2. Complete the production implementation and migrate every affected production consumer. Keep required evidence statements separate from fulfilled behavior and verification proof, marking unproved behavior unproved.
3. Write or update the entire required test suite without running it. Make every test and fixture change in this step, including caller migrations and deletions.
4. Run all required checks across the whole scope in one [round](#rounds). Record observed results.
5. Fix all in-scope findings by cause in one batch. Repeat applicable steps 2 and 3 for the corrections.
6. Repeat steps 4 and 5 until a complete round finds no in-scope defects and all acceptance criteria hold.

Reserve probes, experiments, test runs, compilation, builds, previews, renders, measurements and CI checks for verification. Prohibiting execution or verification does not prohibit authorized development or edits; honor separate restrictions on writing code or tests.

## Research

Read the request, source, contracts, original research and existing evidence. Identify requirements, dependencies, consumers, prior attempts, conflicts and every defect visible within scope. Report unrelated findings separately.

Trace each defect to its first violated contract. Distinguish established causes from hypotheses and identify evidence that would disprove each hypothesis. Where only a run can decide, preserve the original inputs and defer that check to verification.

Study methods at their sources, never from memory, and explain why the chosen method fits unless [prescribed](#prescribed-methods).

## Rounds

Check changed and preserved behavior through every affected consumer. Collect all applicable results, measurements, images, logs and review findings before correcting any.

Confirm each suspected cause with a check that could disprove it. List each failure, its root cause and contributing factors. Reopen the diagnosis for new or recurring failures.

If an instrument fails during verification, discard conclusions based on faulty output. Finish independent checks and diagnose the instrument in a separate round. Verify any authorized repair through the affected consumer before repeating the blocked observations.

Never treat an evidence statement, declaration or structural check as fulfilled behavior or proof. Keep missing checks and unproved claims open. In a read-only assignment, report findings without making corrections.

## Prescribed methods

Apply the prescribed method under the original conditions. Report contrary evidence. Leave changes to a user-prescribed method to the user.

For a method prescribed by a skill alone, require a complete round of contrary evidence before revising it. Change just the disproved premise and repeat verification under the same conditions.

## No waiting

Continue every independent authorized task while a dependency, decision or result is pending; request each missing dependency from its owner immediately and resume blocked work as soon as its prerequisite exists.

End a turn only when no ready authorized work remains for you: when all ready delegated work is dispatched with event delivery confirmed, or when a pending user decision or missing authorization blocks every remaining task, in which case report the unfinished work and exact blocker. Keep the mission open until completion; never claim completion from a handoff or partial result.
