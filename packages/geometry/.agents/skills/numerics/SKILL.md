---
name: numerics
description: Decides numerical results in binary64 at film tolerance and certifies them.
---

# Numerics

Read the root `optimization` skill first.

The owning compiler service sets each tolerance and iteration budget under [Algorithms](../../../../../.agents/skills/development/convention.md#algorithms). State the units, applicable range and source. Keep measurements for a single case with that case. A missing bound cannot justify a clearance certificate.

## Keep values representable

Rescale by a power of two before squaring or multiplying lengths whose product can leave the binary64 range. A power of two changes no significand bits. Refuse a ratio the scaled values can no longer represent instead of returning a rounded zero.

## Decide and certify

| Task | Read |
| --- | --- |
| Decide a sign, enclose a value or isolate a root | [Certification](certification.md) |
| Draw reproducible values | [Reproducible draws](determinism.md) |
