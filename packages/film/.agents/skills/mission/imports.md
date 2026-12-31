# Check Film imports

In shipped source, import implementation code only from the public roots of `@automovie/kinematics`, `@automovie/physics` and `@automovie/geometry`, never import `three`, and follow the [Node built-in restriction](../../../../../.agents/skills/development/implementation.md#determinism).

Receive contracts by injection from `@automovie/compiler`.

Add no pass-through facade over `@automovie/geometry`.
