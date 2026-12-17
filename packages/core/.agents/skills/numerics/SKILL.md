---
name: numerics
description: Decides numerical results in binary64 at film tolerance and certifies them.
---

# Numerics

A film shows a body to about a millimetre. Refine a solve to the [film tolerance](../../../src/constants/AutoMovieCoreFilmTolerance.ts) its consumer grades, never finer, and read the bound from that owner. A value measured for one case keeps its own constant.

Separate three numbers that look alike. A tolerance is what the consumer accepts. An evaluation budget limits work and certifies nothing. An error bound encloses the exact answer. Report a result against the one it was checked with.

## Keep values representable

Rescale by a power of two before squaring or multiplying lengths whose product can leave the binary64 range. A power of two changes no significand bits. Refuse a ratio the scaled values can no longer represent instead of returning a rounded zero.

## Decide and certify

| Task | Read |
| --- | --- |
| Decide a sign, enclose a value or isolate a root | [Certification](certification.md) |
| Draw, order and hash reproducibly | [Determinism](determinism.md) |
