# Compiler migration

Complete all five steps for every assigned path.

1. Trace callers through publication. Migrate each consumer and cover success, refusal, retained results and diagnostic order where reachable. Explain any remaining direct calls.
2. [Review](../review/SKILL.md) the changes against the previous behavior. Check evaluation order, repeated preparation and unused inputs.
3. Run the [focused local unit tests](../development/testing/SKILL.md) on the edited revision. Record the selection, results and timings. Keep unverified paths open.
4. Investigate slow cases. Separate startup and imports from motion work. Compare the same input with and without the relevant hint. Check preparation and sampling counts to locate compiler costs. Preserve output and quality checks.
5. Fix owned causes and verify the whole affected selection. For a shared compiler cause, send its owner a reproducer, measurements, alternatives and a recommended optimization with tradeoffs. Verify the consumer again after the repair.
