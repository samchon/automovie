# Primitive ownership

## Owners

- `engine` owns universal kernels: support geometry, kinematics, time queries.
- The authoring layer in `motions` owns the human commands.
- The grammar's owner in `motions` owns composition axes and operators.

Put each solver, search, fit and optimization in one of these owners. [Package boundaries](../../project/SKILL.md#packages) give each package's scope.

## Missing capabilities

When a template needs a capability the primitives lack, implement it first at its owner. Give it a typed interface, tests and its stated cost per preparation and per sample.

Export the function and its types from the package entry point. Check from the installed entry points that the SDK runs motions, composes them and authors new ones through the public API alone.

## Sources

Before designing a primitive, read how the repositories in `D:/github/contributions` solve the same problem, including their unit tests. Start from the entry points listed in `.agents/local/contributions.md`. Adapt the verified algorithm and its tests under [algorithms](../../development/convention.md#algorithms).

Prefer the methods game engines use, because motion serves film, not physics simulation.
