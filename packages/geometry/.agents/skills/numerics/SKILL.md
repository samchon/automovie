---
name: numerics
description: Decides and certifies binary64 signs, enclosures and roots, solves linear systems and keeps draws reproducible.
---

# Numerics

## Keep values equal on every host

Calculate what enters a declaration, a stored record or a pose with `internal/binary64/binary64Operations`, or `AutoMovieGeometryMath` outside this package. `Math.sin`, `Math.atan2`, `Math.hypot` and the like differ between hosts. `Math.sqrt` is correctly rounded on every host and allowed.

Rescale by a power of two before multiplying lengths whose product can leave the binary64 range. Report a ratio that the scaled values cannot represent, never a rounded zero.

## Certify a sign

A predicate whose answer changes topology, contact or admission needs a certified sign or an enclosure that excludes zero. Every other value is calculated to the tolerance of its consumer.

- **Exact signs:** sum the products as dyadic rationals with integer significands.
- **Enclosures:** round each interval operation outward.
- **Roots on an interval:** isolate the distinct roots by a Sturm sequence before refining them.

## Solve a linear system

Solve a symmetric positive-definite system by Cholesky factorization, and any other by general elimination. Decide positive definiteness from scaled Schur pivots.

## Reproducible draws

Key each declared draw by its seed, stream and ordered stable identifiers, and by the repetition index where each repeat draws anew. Reordering independent declarations or skipping an output leaves each retained draw unchanged.
