---
name: numerics
description: Decides numerical results in binary64 at film tolerance and certifies them.
---

# Numerics

Read the root `optimization` skill first.

Give a value measured for one case its own constant instead of a [film tolerance](../../../src/constants/AutoMovieCoreFilmTolerance.ts).

## Keep values representable

Rescale by a power of two before squaring or multiplying lengths whose product can leave the binary64 range. A power of two changes no significand bits. Refuse a ratio the scaled values can no longer represent instead of returning a rounded zero.

## Decide and certify

| Task | Read |
| --- | --- |
| Decide a sign, enclose a value or isolate a root | [Certification](certification.md) |
| Draw reproducible values | [Reproducible draws](determinism.md) |
