---
name: numerics
description: Decides and certifies binary64 signs, enclosures and roots, solves linear systems and keeps draws reproducible.
---

# Numerics

## Keep values representable

Rescale by a power of two before squaring or multiplying lengths whose product can leave the binary64 range. A power of two changes no significand bits. Refuse a ratio the scaled values can no longer represent instead of returning a rounded zero.

## Solve a linear system

Solve a symmetric positive-definite system by Cholesky factorization. Decide positive definiteness from scaled Schur pivots, and solve any other system by general elimination.

## Decide and certify

| Task | Read |
| --- | --- |
| Decide a sign, enclose a value or isolate a root | [Certification](certification.md) |
| Draw reproducible values | [Reproducible draws](determinism.md) |
