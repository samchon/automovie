---
name: development-testing
description: Type-checks, writes and runs AutoMovie tests and checks.
---

# Testing

## Type checking

Type-check locally only with the test ttsc watch, `pnpm test:types:watch`. It checks the test program without emitting files. Run one watch per checkout, and start it only when none is running.

Type errors and compile state never hold a commit or a push. Fix each error by cause in the next round.

Report files outside the watched test program as unchecked.

## Checks

| Read | For |
| --- | --- |
| [Unit tests](unit.md) | Write a unit suite for package code |
| [Work-count guards](work-counts.md) | Guard an optimization or a prepared value |
| [Integration checks](integration.md) | Check a real host, installed SDK or package wiring |
| [Running](running.md) | Select and run tests locally or in CI |
| [Visual debugging](../../visual-debugging/SKILL.md) | Verify a render, viewer or capture change |
