# src/text/AutoMovieGeometryText.ts#AutoMovieGeometryText.compareCodeUnits

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/text-order/compareCodeUnits.ts` orders two strings by their UTF-16 code units. Canonical JSON sorts member names with it. Compiler, Exchange, Film, Host, Kinematics, Recovery and Render sort their own identities and findings with it, so no order depends on the locale of the host. The function reads its two operands and knows no caller. `src/text/AutoMovieGeometryText.test.ts#orders strings strictly by UTF-16 code units across ASCII, prefixes and supplementary pairs` requires the order that a comparison by code points would reverse. It passes on the present source.

The source settles this answer. The cases of the consumers have not run on it, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The result is minus one, zero or one, without a distance or a position. Nothing is allocated.
- Shape construction: Not applicable to text.
- Spatial queries: Not applicable to text.
- Coupling: Reviewed. ECMAScript defines the relational comparison of two strings by the first code unit in which they differ, or by their length if one starts the other. That is the requested order, so no table or collator takes part.
- Numerical decisions: Applied. Code units are integers and compared exactly. Swapping the operands swaps the two tests and so negates the result.
- Approximation: Not applicable. The order is exact and total.

At most two comparisons run, and each stops at the first differing code unit, so two strings with a common start of C units cost at most 2(C + 1) reads. A comparison that splits both strings into code points first reads and stores both of them whole. The public case is the independent control: it states the expected order of all pairs of eleven strings, with U+10000 before U+FFFF, as only their code units give it.

The source settles this answer. Independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The comparison depends on its two operands alone and retains nothing, so an edit and its undo compare afresh. A prepared key of a string would hold the same code units and cost as much to compare.

The source settles this answer. Independent review and CI are still due.

- satisfied: true
