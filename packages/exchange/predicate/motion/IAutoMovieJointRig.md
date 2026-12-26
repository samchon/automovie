# src/motion/IAutoMovieJointRig.ts#IAutoMovieJointRig.canonicalize

## @evidence .agents/skills/contracts/clauses.md#format-decides

The caller's function decides which spellings are one name.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

A missing name stays null and names are compared as written when the function is absent (`src/internal/joint-names/claimJoints.ts:28-30`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

No method or constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No public test passes a rig of its own with this function. Repair: add one on an unrelated rig.

- satisfied: false
