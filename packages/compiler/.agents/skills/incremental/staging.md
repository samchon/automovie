# Passes of a staging

- Return each pass's best value with its finding and continue with that value. An error must never discard it, silence another statement or restart staging.
- Repeat folding, checking and measurement only for each body's [changed pieces and their dependents](../../../../../.agents/skills/optimization/reuse.md#change-an-input). Pass prior staging reports when inputs overlap so unchanged spans are not re-isolated or re-checked, and write the whole motion once at the end.
- Match each [report proof](../../../../../.agents/skills/optimization/work.md#demand) to the staging edition, interval and sides of each cut it covers, without replaying motion to verify what a solve already proved.
- Handle new state in one change across body initialization, cuts at decisions, later leg renumbering, writing, motion sampling and the staging that continues the motion, preserving continuation state such as engagement history and carried marks.
