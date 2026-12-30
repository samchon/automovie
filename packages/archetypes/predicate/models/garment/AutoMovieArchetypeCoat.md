# src/models/garment/AutoMovieArchetypeCoat.ts#AutoMovieArchetypeCoat.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The collar, belt, fasteners and optional pocket bags contribute their own panels, openings and sites to the torso.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The cut declares the lapel roll and collar seams. The compiler solves their lengths and resolves slider stops.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The coat suite checks five collar and length combinations, continuous folds, belt loops, buckle choices and findings for invalid measurements.

A direct caller is `src/models/garment/AutoMovieArchetypeCoat.test.ts`.

On `211fd058ed8` with working changes, the coat suite passed in the 47 coat, hoodie and trouser cases. The `declareCoat` callers checked the moving pull, collar turn and belt support. The shawl, notch and pocket cases measured the lapel outline, notch angle, pocket width and folded lip. Archetypes still needs the full garment suite with the current site reader.

- satisfied: false

# src/models/garment/AutoMovieArchetypeCoat.ts#AutoMovieArchetypeCoat.block

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The block exposes four lower ports and scopes the pockets, belt and front closures together. An attached waist omits the hem sites and overlapping front extension.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The same run references identify the seams for fitting and the panels for sewing. No placement or fit is solved here.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The coat suite joins four tails to a pocketless coat and checks its open fronts and belt. A zipped block checks pocket rims, slider stops and the scoped finding for a missing tooth.

A direct caller is `src/models/garment/AutoMovieArchetypeCoat.test.ts#joins a pocketless belted coat at the waist without closing the front`.

The pocketless waist and zipped pocket block passed in the coat suite on `211fd058ed8` with working changes. `upperBlock` kept the openings and the slider stops on their own block. Archetypes still needs the full garment suite with the revised block builder.

- satisfied: false
