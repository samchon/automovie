---
name: numerics
description: Decides and certifies binary64 signs, enclosures and roots, solves linear systems and keeps draws reproducible.
---

# Numerics

- Use `internal/binary64/binary64Operations` for transcendentals and powers in declarations, stored records, meshes and poses. Outside this package use `AutoMovieGeometryMath`. Never call host `Math.sin`, `Math.atan2`, `Math.hypot`, `Math.pow` or similar functions because results vary by host. `Math.sqrt` is exact and allowed.
- Rescale by a power of two before multiplying lengths whose product can leave the binary64 range. Report a ratio that scaled values cannot represent instead of returning a rounded zero.
- Decide positive definiteness of linear systems from scaled Schur pivots.
- Split independent or block-diagonal linear systems by connected component, share factorizations across right-hand sides while structure or values hold, and before [reusing a basis](../../../../../.agents/skills/optimization/solving.md#linear-systems), match its variables and constraints by identity and check that its columns remain independent in the new matrix.
- Prefer closed forms, recurrences, analytic derivatives and error-bounded piecewise fits over repeated bisection or nested descents, stopping at the consumer's tolerance rather than machine precision.
- Key each declared draw by seed, stream and ordered stable identifiers. Include the repetition index when repeats draw anew. Reordering independent declarations or skipping an output must leave other draws unchanged.

## Certify a sign

Certify a sign or an enclosure excluding zero only for predicates that decide topology, contact or admission. Compute every other value to its consumer's tolerance, and break exact ties in declared order.

- Sum products for exact signs as dyadic rationals with integer significands.
- Round every interval enclosure operation outward.
- Isolate distinct roots on an interval with a Sturm sequence before refining them, stopping when the output error bound meets the consumer's tolerance.
