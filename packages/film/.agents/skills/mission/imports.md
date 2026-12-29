# Check Film imports

In shipped source, import implementation code only from the public roots of `@automovie/kinematics`, `@automovie/physics` and `@automovie/geometry`. Never import or dynamically load `node:` modules or `three` there.

Receive contracts by injection from `@automovie/compiler`.

Do not add a pass-through facade over `@automovie/geometry`.
