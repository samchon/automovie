# Testing

## Type checking

Use one `pnpm test:types:watch` process for all local type checking. It checks the test program without emitting files.

Never leave the checkout uncompilable. Commit a file only after a watch cycle that started after its last edit reports no error in it.

Report files outside the watched test program as unchecked.

## Tests

| Read | For |
| --- | --- |
| [Unit tests](testing/unit.md) | Write, place or migrate a unit suite |
| [Work-count guards](testing/work-counts.md) | Guard an optimization or a prepared value |
| [Integration checks](testing/integration.md) | Check a real host, installed SDK or package wiring |
| [Running](testing/running.md) | Select and run tests locally or in CI |

## Visual changes

Verify a render, viewer or capture change under [visual debugging](../visual-debugging/SKILL.md).

## Scaffold distribution

Check the files, substitutions and shared skills a new project receives. The installer includes untracked scaffold files.

For installation changes, verify the installed entry point and run `lint`, `evidence` and `test` in a generated project when the task permits.

Preserve local choices, contracts and repairs when updating an existing production.
