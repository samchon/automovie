# src/executable/capture/listHumanCaptureExpressionActions.ts#listHumanCaptureExpressionActions

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 5 files of its import closure (`listHumanCaptureExpressionActions.ts`, `faceHumanCaptureAction.ts`, `weighHumanFace.ts`, `HUMAN_EXPRESSIONS.ts`, 1 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. Its weights are preset inputs of the capture, and the expression shares are stated as estimates (`src/internal/face-channels/HUMAN_EXPRESSIONS.ts`). It scales no length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/weighHumanFace.ts:9` `HUMAN_EXPRESSIONS[expression] ?? []` turns an unknown expression into no channel without a finding. Repair: report the unknown name.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
