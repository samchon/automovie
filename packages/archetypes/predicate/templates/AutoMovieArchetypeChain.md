# src/templates/AutoMovieArchetypeChain.ts#AutoMovieArchetypeChain.arm

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`arm` delegates once to `src/internal/templates/declareChainArm.ts#declareChainArm`, which chains the authored links in declaration order, takes each next placement from the prior link's named tip ref, and passes the accumulated slots and published tip to `src/internal/templates/mountParts.ts#mountParts`. Link inputs, tips, joints and faults pass unchanged; no link transform, travel, clearance or mass is calculated locally. The compiler and geometry owners evaluate the chained joins and findings. `src/templates/chain.test.ts` covers link rest turns and slide followers; execution and independent review remain unverified here.

- satisfied: true

# src/templates/AutoMovieArchetypeChain.ts#AutoMovieArchetypeChain.growth

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`growth` delegates once to `src/internal/templates/declareChainGrowth.ts#declareChainGrowth`, which forwards the root body, supplied branches, publication map and authored faults to `src/internal/templates/mountParts.ts#mountParts`. No branch placement, growth rule, fit or mass is solved; the compiler and geometry owners evaluate the joins, slots and findings. `src/templates/chain.test.ts` covers branch growth and published tips; execution and independent review remain unverified here.

- satisfied: true

# src/templates/AutoMovieArchetypeChain.ts#AutoMovieArchetypeChain.bodyPlan

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`bodyPlan` delegates once to `src/internal/templates/declareChainBodyPlan.ts#declareChainBodyPlan`, which repeats the authored limb at the declared keyed places, names each limb join from the limb name and key, and forwards the resulting slot and optional cages to `src/internal/templates/mountParts.ts#mountParts`. Authored places, limbs, side labels, cages and faults pass unchanged; no symmetry or clearance is inferred, checked or solved locally. The compiler and geometry owners evaluate repeated limbs, joints and findings. `src/templates/chain.test.ts` covers limb repetition, followers, locks and reordered sockets; execution and independent review remain unverified here.

- satisfied: true

# src/templates/AutoMovieArchetypeChain.ts#AutoMovieArchetypeChain.link

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`link` delegates once to `src/internal/templates/declareChainLink.ts#declareChainLink`, which returns the authored part leaf with added `root` and `tip` ports whose facing frames use the authored root, tip, about and along values. No vertex, direction, length or angle is computed; the compiler and geometry owners evaluate the port frames and any invalid values. `src/templates/chain.test.ts` covers common directions and authored faults; execution and independent review remain unverified here.

- satisfied: true
