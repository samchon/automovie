---
name: numerics
description: Decides and certifies binary64 signs, enclosures and roots, solves linear systems and keeps draws reproducible.
---

# Numerics

- Compute every transcendental and power entering a declaration, stored record, mesh or pose with `internal/binary64/binary64Operations`, or `AutoMovieGeometryMath` outside this package. Never call host `Math.sin`, `Math.atan2`, `Math.hypot`, `Math.pow` or similar transcendentals, which differ across hosts; `Math.sqrt` is exact and allowed.
- Rescale by a power of two before multiplying lengths whose product can leave the binary64 range. Report a ratio that scaled values cannot represent instead of returning a rounded zero.
- Decide positive definiteness of linear systems from scaled Schur pivots.
- Before [reusing a basis](../../../../../.agents/skills/optimization/solving.md#linear-systems), match its variables and constraints by identity and check that its columns remain independent in the new matrix.
- Key each declared draw by its seed, stream, ordered stable identifiers and repetition index when repeats draw anew. Reordering independent declarations or skipping an output changes no other draw.

## Certify a sign

Certify a sign or an enclosure excluding zero only for predicates that decide topology, contact or admission. Compute every other value to its consumer's tolerance, and break exact ties in declared order.

- Sum products for exact signs as dyadic rationals with integer significands.
- Round every interval enclosure operation outward.
- Isolate distinct roots on an interval with a Sturm sequence before refining them.
