# Package settings

Vary a setting only for a requirement that applies to the whole package. Never exempt a file or test to pass a check.

## Lint

Set `format.severity` to `"off"`. Allow `pnpm format` to rewrite files without failing lint.

Enable `deterministicPow` for [deterministic arithmetic](../../../../.agents/skills/development/implementation.md#determinism) in Compiler, Geometry, Physics, Kinematics, Film and Human. Exclude the type-only Interface.
