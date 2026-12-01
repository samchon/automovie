# Primitive ownership

## Owners

- `engine` owns universal kernels: support geometry, kinematics, time queries.
- The authoring layer in `motions` owns the human commands.
- `legged/` and `entity/` in `motions` own the non-human commands.
- The grammar's owner in `motions` owns composition axes and operators.

Put each solver, search, fit and optimization in one of these owners. [Package boundaries](../../project/SKILL.md#packages) give each package's scope.

## Missing capabilities

When a template needs a capability the primitives lack, land it first at its owner under [public SDK](../../development/convention.md#public-sdk), interface first. Divide that interface under [pose by time](../laws/law-design.md#pose-by-time). Give it tests and its stated cost per preparation and per sample.

Document it under [comments](../../development/convention.md#comments). Check from the installed entry points that the SDK runs motions, composes them and authors new ones through the public API alone.

## Sources

Take each algorithm from the first open source that solves the problem:

1. `D:/github/contributions`: port the implementation and its unit tests.
2. The web: clone a repository that solves it into that folder.

Port it under [algorithms](../../development/convention.md#algorithms), divided under [pose by time](../laws/law-design.md#pose-by-time) whatever form the source has. Cite the repository, commit and file, or the web source, beside the code and in the commit message.

Prefer the methods game engines use, because motion serves film, not physics simulation.
