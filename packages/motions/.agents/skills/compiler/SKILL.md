---
name: compiler
description: Traces motion declarations to the compiler services that execute them.
---

# Motion compiler

Apply these rules in the [owning compiler services](../action-design/principle.md#owners). Kinematics owns motion queries. Physics owns simulation, sweeps and continuous clearance. Keep the motion declaration package independent of execution.

| Task | Read |
| --- | --- |
| Choose a method, decide what to store or judge a cost | The root `optimization` skill |
| Add an operation or a service, bind a nested call, validate a declaration or track what is fixed or live | [Declarations](declarations.md) |
| Select and order work, decide what to prepare at each input, or handle a miss or refusal | [Execution](execution.md) |
| Place an action, agree on a shared clock, transform rates or join moving actions | [Clocks](clocks.md) |
| Share a value or settle a placement after an edit | [Reuse](reuse.md) |
| Solve a pose, fit a path or prepare playback | [Motion optimization](../optimization/SKILL.md) |
| Check what a plan exposes, shares and runs | [Plan comparison](../verification/plans.md) |
