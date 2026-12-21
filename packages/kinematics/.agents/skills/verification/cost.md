# Measure motion cost

Follow the [measurement rules](../../../../../.agents/skills/optimization/measurement.md) and [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards). [Count the work](plans.md#count-actual-work) at the actual caller, through every requested actor.

Measure cold preparation, incremental edit cost, first read, sustained sampling and retained memory separately on [matched single-stage trials](../../../../../test/.agents/skills/benchmarks/SKILL.md). Time all visible actors against the frame time left after rendering and other consumers.
