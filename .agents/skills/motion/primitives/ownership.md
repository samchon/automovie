# Primitive ownership

## Owners

- `engine` owns universal kernels: support geometry, kinematics, time queries.
- The authoring layer in `motions` owns the human commands.
- The grammar's owner in `motions` owns composition axes and operators.

Put each solver, search, fit and optimization in one of these owners. [Package boundaries](../../project/SKILL.md#packages) give each package's scope.

## Missing capabilities

When a template needs a capability the primitives lack, implement it first at its owner. Give it a typed interface, tests and its stated cost per preparation and per sample.

Export the function and its types from the package entry point, and document it under [public JSDoc](../../development/convention.md#public-jsdoc). Check from the installed entry points that the SDK runs motions, composes them and authors new ones through the public API alone.

## Sources

Take each algorithm from the first source that solves the problem:

1. `D:/github/contributions`: port the implementation and its unit tests.
2. The web: clone a repository that solves it into that folder.
3. A design under the skills, recording the searches that came up empty.

Port it under [algorithms](../../development/convention.md#algorithms). Cite the repository, commit and file, or the web source, beside the code and in the commit message.

Prefer the methods game engines use, because motion serves film, not physics simulation.
