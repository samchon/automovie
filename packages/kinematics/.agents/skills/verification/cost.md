# Measure motion cost

Follow the [measurement rules](../../../../../.agents/skills/optimization/measurement.md). [Count the work](plans.md#count-actual-work) at the actual caller.

Trace compilation and playback through every requested actor. Compare single-core preparation with the take budget.

Measure the first read and sustained sampling separately. Time all visible actors against the frame time left after rendering and other consumers.
