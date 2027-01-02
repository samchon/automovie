# Kinematics

AutoMovie is an animator. In `@automovie/kinematics`, compile motion declarations into time-continuous trajectories, prepared playback readers and compiled-motion audits for any rig. Use [curves and moving anchors](.agents/skills/mission/strategy.md) for every action without simulation.

- Use the same [general passes](.agents/skills/compiler/declarations.md#test-a-pass-for-generality) for every action, body and rig.
- Start with the [declared motion](.agents/skills/mission/strategy.md) and solve only unmet constraints to the [applicable tolerance](.agents/skills/solving/tolerances.md).
- Limit a [declaration fault](.agents/skills/compiler/binding.md) to its statement so the rest plays.
- Isolate requests and [inject host callbacks](.agents/skills/mission/ownership.md#boundaries-and-targets).
- Require [zero solves during playback](.agents/skills/verification/work.md).

| Task | Skill |
| --- | --- |
| Choose a calculation or check ownership, imports and animation boundaries | [Mission](.agents/skills/mission/SKILL.md) |
| Write, change or review a service, public function, method or evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Test a pass, add an operation or state, bind declarations, track reads, schedule clocks or join actions | [Motion compiler](.agents/skills/compiler/SKILL.md) |
| Apply joint limits, solve poses, fit paths or clips, check contacts or track attachments | [Motion solving](.agents/skills/solving/SKILL.md) |
| Verify compiled motion, execution order, edit reuse or operation counts | [Verification](.agents/skills/verification/SKILL.md) |
