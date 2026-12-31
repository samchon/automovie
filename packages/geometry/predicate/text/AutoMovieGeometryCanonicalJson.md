# src/text/AutoMovieGeometryCanonicalJson.ts#AutoMovieGeometryCanonicalJson.canonicalize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/canonical-json/canonicalize.ts` writes one text for equal plain records, arrays, mesh streams and scalars. Compiler, Exchange, Film, Human and Kinematics take identities from it, so none of them orders members or formats numbers itself. No branch knows a caller or a record type. `src/text/AutoMovieGeometryCanonicalJson.test.ts#Canonical JSON v2 has one implementation and one identity on every runtime` compares texts and digests, and `src/text/AutoMovieGeometryCanonicalJson.test.ts#canonicalizes typed arrays, array holes, and refuses bigint, accessors, and lone surrogates while text digest replaces lone surrogates with U+FFFD` covers streams, holes and refusals. Both pass on the present source.

The source settles this answer. The cases of the consumers have not run on it, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Only the text is formed. Each member and array slot has its descriptor read once, which finds a hole, refuses an accessor without calling it and gives the value. Looking a slot up apart from its descriptor would read it twice. Mesh streams hold numbers alone and skip descriptors.
- Shape construction: Not applicable to text.
- Spatial queries: Not applicable to text.
- Coupling: Applied. Member names are sorted by `compareCodeUnits` and checked with string values by `assertScalarString`. A set of the containers now open finds a cycle, and a container met twice without a cycle is written twice.
- Numerical decisions: Reviewed. A finite number takes the shortest decimal that reads back to it, which is the form RFC 8785 requires, and negative zero becomes zero. A number that is not finite becomes null. RFC 8785 refuses such a number, so the format follows the RFC in order and number form but not in this admission.
- Approximation: Not applicable. Every finite number is written so that it reads back to its binary64 value.

A value of N scalars and records of K members costs O(N) reads and O(K log K) comparisons per record.

- `src/internal/canonical-json/canonicalize.test.ts#agrees with the published examples of RFC 8785` takes the text, the member order and nine numbers from the RFC, which detects an order by code points, a wrong escape and a number form of another length.
- `src/internal/canonical-json/canonicalize.test.ts#agrees with an encoder apart from it on generated values, in any order of their members` compares 400 nested values and their reversed members with an encoder over the host's sort and leaf forms.
- `src/internal/canonical-json/canonicalize.test.ts#reads each slot and member once, and a mesh stream without descriptors` allows one read for each of 16 and 32 slots and two for each member, one of which lists the members. A loop that asks for a slot or a descriptor before it reads the value exceeds both. A stream asks for no descriptor and has the text of an equal array.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The set of open containers lives for one call, and leaving a container removes it even after a refusal. The input is only read. Nothing is retained, since a value may be edited between calls, so an edit and its undo are encoded afresh. A caller that needs one text twice keeps the text.

The source settles this answer. Independent review and CI are still due.

- satisfied: true
