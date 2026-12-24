---
name: numerics
description: Decides and certifies binary64 signs, enclosures and roots, solves linear systems and keeps draws reproducible.
---

# Numerics

## Keep values representable

Rescale by a power of two before squaring or multiplying lengths whose product can leave the binary64 range. A power of two changes no significand bits. Report a ratio the scaled values can no longer represent instead of returning a rounded zero.

## Keep values equal on every host

Calculate what enters a declaration, a stored record or a pose with `internal/binary64/binary64Operations`, or `AutoMovieGeometryMath` outside this package. `Math.sin`, `Math.atan2`, `Math.hypot` and the like differ between hosts. `Math.sqrt` is exact and allowed.

## Solve a linear system

Solve a symmetric positive-definite system by Cholesky factorization. Decide positive definiteness from scaled Schur pivots, and solve any other system by general elimination.

## Certify a sign

Floating-point evaluation near zero can return either sign. A predicate whose answer changes topology, contact or admission needs a certified sign or an enclosure that excludes zero. Every other value is calculated to the tolerance of its consumer.

- **Exact signs:** every finite binary64 value is a dyadic rational $x=m\cdot2^{e}$ with integer $m$. Decompose each factor, multiply significands and add exponents, then shift all products to their least common exponent. The integer sum then has the exact sign of the sum of products. Use this for orientation, side and coincidence tests whose operands are finite inputs.
- **Enclosures:** round each interval operation outward to the adjacent representable value, so the result contains the exact one.
- **Roots on an interval:** isolate distinct roots before refining them. Convert coefficients to exact integers, take the square-free part and count the distinct roots on the interval from the sign changes of its Sturm sequence, with neither endpoint a root. Seed narrow intervals from closed-form estimates and keep each only when the count certifies it. Split the widest undecided interval next.

## Reproducible draws

Key each declared draw by its seed, stream and ordered stable identifiers, outermost owner first. Include the repetition index when the contract requests an independent draw per repeat. Keep evaluation order and the number of previous reads out of the key.

Check that reordering independent declarations, skipping an unused output and requesting a subset leave each retained draw unchanged.
