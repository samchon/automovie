# Package settings

Vary a setting only for a requirement that applies to the whole package. Never exempt a file or test to pass a check.

## Lint

Keep the shared `format` block with `format.severity` set to `"off"`.

Enable `deterministicPow` for [deterministic arithmetic](../../../../.agents/skills/development/implementation.md#determinism) in Compiler, Geometry, Physics, Kinematics, Film and Human. Exclude the type-only Interface.
