# src/executable/capture/underwear/mountHumanDressingFit.ts#mountHumanDressingFit

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

The mount obtains each garment from the supplied fit. It gathers every skin copy in the order given by the source map and every physical mesh in the order given by the rig. Only the model and the layer declarations determine the number of vertices and draw buffers. The colour and the name come from each layer. No pose or dimension identifies a person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The Three.js vertex reader supplies posed XYZ in model metres. Triangles index these triples, and each draw buffer uses three float32 channels per vertex. The material still assigns every garment the same roughness of 0.88 without a material basis. Establish a source for this dimensionless value or carry the garment's authored material.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Before acquiring the fit, the mount checks that its regions cover all original skin rows and records which drawn copies share a row. It checks their order and positions on every placement. It hides every layer before reading the pose. Either an uncovered region or an independent physical finding keeps a required outfit hidden with the original report as the cause. A diagnostic drawing may display the measured layers with that report. Disposal retires this mount before releasing its resources. The method of measuring the fit is supplied by the caller. The measurement path through `fitHumanUnderwear` still depends on host transcendental functions in `measureGarmentWearer.ts`. Replace those calls with deterministic geometry operations.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

The adjacent `prepareHumanUnderwearMount.test.ts` varies the orientation and presence of a separately drawn attachment on a registered tube. It also uses the average woman for the sports set. The sports set has failed coverage, and the same motion and copy checks on unrelated body builds remain unproven.

- satisfied: false
