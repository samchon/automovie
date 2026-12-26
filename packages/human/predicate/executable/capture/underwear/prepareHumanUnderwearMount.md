# src/executable/capture/underwear/prepareHumanUnderwearMount.ts#prepareHumanUnderwearMount

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

The wrapper passes the supplied wearer and garment choice to the fit. The separate mount reads the posed parts by declared source row. A common law for the complete fit remains unproven. Check the garment declaration, wearer measurements and layer placement for assumptions tied to one person.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The mount uses the IEEE 754 binary32 position range for its draw buffers. The dimensionless roughness of 0.88 still lacks a material basis. Establish that basis and verify the scaling of the underlying fit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

The wrapper supplies the fitted set to `mountHumanDressingFit` after that operation has found the body and each required attachment. It passes the required flag to both the product reader and the mount. The mount verifies the original rest shape, parent chains and source mapping before acquiring the fit. A failed required fit retains its report and keeps both layers hidden, including when the measured areas are covered but the cloth fails an independent limit. The wearer measurement still calls host `Math.hypot` and `Math.atan2` in `src/internal/garment-wearer/measureGarmentWearer.ts`. Replace these calls with deterministic geometry operations.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/underwear/prepareHumanUnderwearMount.test.ts`, `packages/human/src/executable/capture/underwear/buildHumanDressedMatrix.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
