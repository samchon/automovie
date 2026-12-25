# src/render/AutoMovieFilmRenderSemanticMask.ts#AutoMovieFilmRenderSemanticMask.admitAutoMovieSemanticMaskCapacity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the entity count decides admission.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Comparison with the number of 24-bit colours other than black; a larger count returns a capacity error with `required` and `limit`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmRenderSemanticMask.test.ts` admits the limit and asserts the refusal of limit + 1, which has no colour to give.

- satisfied: true

# src/render/AutoMovieFilmRenderSemanticMask.ts#AutoMovieFilmRenderSemanticMask.autoMovieSemanticMaskNodeIndex

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the mask's entries and their node names decide the index.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Map construction; no method and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member. Repair: assert the index of derived masks over unrelated scenes through the public name.

- satisfied: false

# src/render/AutoMovieFilmRenderSemanticMask.ts#AutoMovieFilmRenderSemanticMask.canonicalAutoMovieSemanticMaskPayload

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the mask's fields decide the canonical order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Code-unit ordering of identifiers and fixed field order; no method with constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member; `src/render/AutoMovieFilmRenderSemanticMask.test.ts` observes it only indirectly, by one reversed entry list in the sidecar test. Repair: assert its order directly on entries, nodes and unaddressed lists permuted in several ways.

- satisfied: false

# src/render/AutoMovieFilmRenderSemanticMask.ts#AutoMovieFilmRenderSemanticMask.deriveAutoMovieSemanticMask

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the render content decides the entries: scene nodes, populations, drawables and the declared environment records; kinds are read as data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Colours come from the 32-bit FNV-1a hash (0x811c9dc5, 16777619) with linear probing, and the digest is SHA-256, each named at its implementation; duplicates and overflow return errors.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmRenderSemanticMask.test.ts` derives scenes of five and six nodes, populations, 100,000 members, caller drawables of an unlisted kind, and asserts the duplicate and capacity refusals.

- satisfied: true

# src/render/AutoMovieFilmRenderSemanticMask.ts#AutoMovieFilmRenderSemanticMask.digestAutoMovieSemanticMask

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the mask payload decides the digest.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

SHA-256 over the canonical JSON payload, named at its implementation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmRenderSemanticMask.test.ts` observes it through the public mask: equal subjects give equal digests, another scene gives another, and altered kind or label is reported as a digest mismatch.

- satisfied: true

# src/render/AutoMovieFilmRenderSemanticMask.ts#AutoMovieFilmRenderSemanticMask.renderAutoMovieSemanticMaskSidecar

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the given value decides the text or the errors.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Verification followed by canonical JSON serialization; no chosen constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmRenderSemanticMask.test.ts` serializes a reordered mask and asserts that nine unsupported, malformed or tampered inputs give the verifier's error and no text.

- satisfied: true

# src/render/AutoMovieFilmRenderSemanticMask.ts#AutoMovieFilmRenderSemanticMask.resolveAutoMovieSemanticMask

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the mask and the colour string decide the entry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Exact colour lookup; an unknown or background colour returns null.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member. Repair: resolve every entry colour, the background and an unknown colour of unrelated masks through the public name.

- satisfied: false

# src/render/AutoMovieFilmRenderSemanticMask.ts#AutoMovieFilmRenderSemanticMask.verifyAutoMovieSemanticMask

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the given value decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Structural checks and digest comparison (SHA-256, named); each fault returns an error with its path.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmRenderSemanticMask.test.ts` verifies a derived and serialized mask and nine faulty inputs, each with its error kind and path.

- satisfied: true
