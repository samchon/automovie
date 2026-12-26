# src/motion/AutoMovieIngestJoints.ts#AutoMovieIngestJoints.bind

## @evidence .agents/skills/contracts/clauses.md#format-decides

The caller's mapping and the file's node names decide the pairs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Missing, ambiguous, repeated and unmapped entries are returned.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Exact name matching of the given mapping; no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls the public function; `src/internal/joint-names/bindJointNames.test.ts` calls the internal one. Repair: call `AutoMovieIngestJoints.bind` on unrelated rigs.

- satisfied: false

# src/motion/AutoMovieIngestJoints.ts#AutoMovieIngestJoints.propose

## @evidence .agents/skills/contracts/clauses.md#format-decides

The caller's rig, its naming conventions and the node structure decide the proposal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Joints that no convention claims are reported as missing or ambiguous.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`src/internal/joint-names/claimJoints.ts` scores conventions by a heuristic of its own with no published method or work. Repair: cite the method it follows or state the rule and its tests.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Public calls pass only `AutoMovieIngestJoints.humanoid`; a non-human rig is tried only by the internal `src/internal/joint-names/proposeJoints.test.ts`. Repair: call the public function with unrelated rigs.

- satisfied: false

# src/motion/AutoMovieIngestJoints.ts#AutoMovieIngestJoints.resolver

## @evidence .agents/skills/contracts/clauses.md#format-decides

The default argument is the human alias table: `jointOf = humanoidBoneOfName` (`src/motion/AutoMovieIngestJoints.ts:62`). Repair: require the naming from the caller.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings

A name that stands for no requested joint resolves to undefined.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The alias table and the name normalization (`src/internal/gltf/rig/`) cite no source. Repair: name the tools each alias comes from.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls the public function. Repair: call it with unrelated joint lists and namings.

- satisfied: false
