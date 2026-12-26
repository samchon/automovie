# src/executable/capture/underwear/prepareHumanWearerBinding.ts#prepareHumanWearerBinding

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

The binding reads the body, its declared source regions and the independent mesh solids of the prepared rig. Each solid supplies its exact part id. A decoration with no solid contributes no obstacle. Names, measures, sex and pose do not select a method.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The scene graph supplies each parent and model matrix. Each distinct edge between a drawn piece and the model enters the binding once. Preparation visits the solids, drawn regions and their parent paths. Each check visits the retained edges and the physical surfaces once. It compares identity and existing matrix values without a geometric tolerance, a discretization or a time limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

The mount owns its references to one instance, preparation, rest shape and set of parents. The scene and the fit share that check. A changed rest shape, missing surface or parent cycle prevents acquisition. A parent shared with another part is accepted only after its path has reached the model. A broken binding stops fitting or inspection before a changed drawing can be shown as measured. Returning to the original parent restores the binding. The operation has no state shared between instances.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

`prepareHumanUnderwearMount.test.ts` moves a skin and a separate solid to another group with an identical transform on a tube. `buildHumanUnderwearMatrix.required.test.ts` checks the required layers on another tube fixture. The same parent changes on unrelated full human builds remain unproven.

- satisfied: false
