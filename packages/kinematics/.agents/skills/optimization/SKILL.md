---
name: optimization
description: Solves poses, paths and playback inside the motion compiler's services.
---

# Motion optimization

Apply this skill to compiler services. Use the [compiler ownership rules](../../../../../.agents/skills/project/SKILL.md#compiler-ownership) for algorithms, evidence and unsupported inputs. Check each method's assumptions against the requested motion before using it.

## Solve and play

| Task | Read |
| --- | --- |
| Choose a method, a solver start, a search order, an accuracy or a table | [Optimization](../../../../../.agents/skills/optimization/SKILL.md) |
| Solve a pose, reach, contact or meeting at an event, or report a failure | [Solve decisive poses](solving.md) |
| Fit a curve between poses or certify clearance and contact over an interval | [Fit and verify a path](paths.md) |
| Prepare holds, blends or a simulated response for playback | [Playback](paths.md#prepare-playback) |
| Retarget or select recorded motion | [Recorded motion](paths.md#use-recorded-motion) |
| Measure preparation and sampling | [Measure the cost](../../../../motions/.agents/skills/verification/performance.md#measure-the-cost) |

## Prepare by input

| Task | Read |
| --- | --- |
| Decide which work to finish when the rig, the target, the interval or the sample time is known | [Work by input](../compiler/execution.md#prepare-by-input) |
| Share or retain a prepared result | [Reuse](../compiler/reuse.md) |
