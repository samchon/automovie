# src/models/garment/AutoMovieArchetypeGarmentClosure.ts#AutoMovieArchetypeGarmentClosure.button

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Closures state point pairs, slider stations and rigid bodies attached to sites.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The SDK resolves closure vertices, solid mass and the faces carrying moving sites.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/internal/garment-closure/declareButton.ts` attaches a solid to the ledge named by the button and leaves the cloth ends as separate particles. `src/models/garment/AutoMovieArchetypeGarmentClosure.test.ts#carries solids and ordered slider stops with scoped fastenings` located the snap at 30 mm on both edges of the scoped tab. The custom body case used the same radius on the slider and button and distinguished the button by its 1,200 kg per cubic metre density. Both passed locally at `018df2b6652` with working changes. Archetypes needs the full suite for the garment callers.

- satisfied: false

# src/models/garment/AutoMovieArchetypeGarmentClosure.ts#AutoMovieArchetypeGarmentClosure.zipper

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Closures state point pairs, slider stations and rigid bodies attached to sites.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The SDK resolves closure vertices, solid mass and the faces carrying moving sites.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The ordered pairs from `src/internal/garment-closure/declareZipper.ts` name the slider stops. `src/models/garment/AutoMovieArchetypeGarmentClosure.test.ts#carries solids and ordered slider stops with scoped fastenings` checked two different stops in closing order at teeth 90 and 150 mm from the base. The custom slider had the mass of a 5 mm radius sphere at 7,800 kg per cubic metre. Empty teeth reported `zip.pairs`. All three controls passed at `018df2b6652` with local changes. Archetypes must verify their callers in the full suite.

- satisfied: false

# src/models/garment/AutoMovieArchetypeGarmentClosure.ts#AutoMovieArchetypeGarmentClosure.lacing

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Closures state point pairs, slider stations and rigid bodies attached to sites.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The SDK resolves closure vertices, solid mass and the faces carrying moving sites.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/internal/garment-closure/declarePairs.ts` numbers the crossovers before composition. `src/models/garment/AutoMovieArchetypeGarmentClosure.test.ts#carries solids and ordered slider stops with scoped fastenings` found `outer.cord.0` and `outer.cord.1` in order on opposite sides of a 100 mm strip at heights of 200 and 240 mm. The two pairs kept separate ends. The empty list case reported `cord.pairs`. Both tests passed on `018df2b6652` with local changes. Archetypes needs the current full suite for the footwear reader as well.

- satisfied: false

# src/models/garment/AutoMovieArchetypeGarmentClosure.ts#AutoMovieArchetypeGarmentClosure.tie

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Closures state point pairs, slider stations and rigid bodies attached to sites.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The SDK resolves closure vertices, solid mass and the faces carrying moving sites.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A tie asks `src/internal/garment-closure/declarePairs.ts` for one pair without a tooth suffix. In `src/models/garment/AutoMovieArchetypeGarmentClosure.test.ts#carries solids and ordered slider stops with scoped fastenings`, `outer.knot` joined the points 270 mm along the sides of the tab. Each kept its own particle on the open cut. The control passed locally on `018df2b6652` with working changes. Archetypes still needs the full suite to confirm the result across garment assemblies.

- satisfied: false

# src/models/garment/AutoMovieArchetypeGarmentClosure.ts#AutoMovieArchetypeGarmentClosure.hardware

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Closures state point pairs, slider stations and rigid bodies attached to sites.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The SDK resolves closure vertices, solid mass and the faces carrying moving sites.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeGarmentClosure.test.ts` exercises this operation through the SDK. A spherical stud stays on the named site with the mass implied by its radius and density.

A direct caller is `src/models/garment/AutoMovieArchetypeGarmentClosure.test.ts#carries solids and ordered slider stops with scoped fastenings`.

`declareHardware` pairs one attachment with its body. The 10 mm radius stud at 1,000 kg per cubic metre had mass π/750 kg. A separately mounted sling retained its explicit 0.1 kg mass. Both passed locally on `018df2b6652` with working changes. Archetypes still needs the full suite for the revised site reader.

- satisfied: false
