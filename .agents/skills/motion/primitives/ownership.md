# Primitive ownership

## Owners

- `engine` owns universal kernels: support geometry, kinematics, time queries.
- The authoring layer in `motions` owns the human commands.
- `legged/` and `entity/` in `motions` own the non-human commands.
- The grammar's owner in `motions` owns composition axes and operators.

Put each solver, search, fit and optimization in one of these owners. [Package boundaries](../../project/SKILL.md#packages) give each package's scope.

## Missing capabilities

When a template needs a capability the primitives lack, land it first at its owner under [public SDK](../../development/convention.md#public-sdk), interface first. Give it tests and its stated cost per preparation and per sample. Divide its interface under [pose by time](../laws/law-design.md#pose-by-time).

Document it under [comments](../../development/convention.md#comments). Check from the installed entry points that the SDK runs motions, composes them and authors new ones through the public API alone.

## Sources

Port each algorithm and its unit tests under [algorithms](../../development/convention.md#algorithms), citing the repository, commit and file, or the paper, in the commit message too. Divide the port under [pose by time](../laws/law-design.md#pose-by-time) whatever form the source has.

Prefer the methods game engines use, because motion serves film, not physics simulation.
