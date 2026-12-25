# src/render/AutoMovieFilmSemanticMaskSpaceNode.ts#AutoMovieFilmSemanticMaskSpaceNode

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The name of the group holding a scene's standable ground, a scene-level record; no action or body.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A string constant; no method.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmSemanticMaskSpaceNode.ts:6` says the test suite asserts that it equals the render package's group name, but no test does (the other side is `packages/render/src/internal/scene-assembly/SPACE_GROUP_NAME.ts:5`). Repair: add that equality test, or correct the comment.

- satisfied: false
