# src/models/garment/AutoMovieArchetypeHoodie.ts#AutoMovieArchetypeHoodie.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The cut declares the hood, drawstrings, cuffs, optional pocket and front closure independently. A pocket spans the pullover front or ends on either side of the zipper.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The compiler fits the hood base to the neck and checks head passage on a pullover.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The hoodie suite measures pocket area and openings, checks drawstring folds and zipper stops, and exercises invalid neck and pocket dimensions.

A direct caller is `src/models/garment/AutoMovieArchetypeHoodie.test.ts`.

On `211fd058ed8` with working changes, the hoodie suite passed in the 47 coat, hoodie and trouser cases. `declareHoodie` produced both rim cords and a slider with successive tooth stops. The hood cases checked the back, crown and rim curves against the chosen head proportions. Both front styles retained the separate rib fabric. Archetypes still needs the full garment suite with the revised cut builders.

- satisfied: false

# src/models/garment/AutoMovieArchetypeHoodie.ts#AutoMovieArchetypeHoodie.block

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The block exposes each lower quarter at the hem or waist. Its scope includes the hood closure, drawstrings and any pocket overlays.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The block names the facing and band runs that form each lower edge. Their lengths and stitched vertices belong to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The hoodie suite measures each hem port on a pullover and a zip-up without pockets. It checks both mouths of the kangaroo pocket after sewing lower panels to the waist.

A direct caller is `src/models/garment/AutoMovieArchetypeHoodie.test.ts#keeps the hood, drawstrings and zipper independent of the pocket and hem band`.

`upperBlock` retained both pocket mouths in the four-panel join and preserved the hood, cords and zip independently of pocket and band. Both checks passed in the hoodie suite on `211fd058ed8` with working changes. Archetypes still needs the full garment suite with the revised block builder.

- satisfied: false
