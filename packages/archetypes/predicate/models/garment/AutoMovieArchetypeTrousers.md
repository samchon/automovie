# src/models/garment/AutoMovieArchetypeTrousers.ts#AutoMovieArchetypeTrousers.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The draft declares four leg panels, cut-on waistband, optional fly, pockets and dart intakes.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The compiler solves the crotch, side and waist lengths from the named runs.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeTrousers.test.ts` covers the SDK contract. The trouser, pocket and dart suites check leg and waist lengths, hardware, opening topology, fabric and findings for impossible measures.

A direct caller is `src/models/garment/AutoMovieArchetypeTrousers.test.ts#cuts a pair from a wearer's measures`.

On `018df2b6652` with working changes the front fly teeth met and impossible leg shares and pocket mouths reported their fields in order.

On `211fd058ed8` with working changes, the centre seam case in `AutoMovieArchetypeTrousers.test.ts` passed for a 0.6 m thigh but failed for a 0.5 m thigh on the same 0.92 m seat. The back seam missed the requested cubic by 7.93 mm horizontally at a sampled height. The centre line meets the fork line beyond the shorter fork. Rotating a handle aimed at that intersection reversed the requested direction. In `trouserPoints` the angle now starts at the chart axis and only the length depends on the intersection. Both thigh sizes passed with the default and custom shares in the 31 selected trouser, pocket, dart and wear cases on the same revision with this change. Archetypes still needs the full garment suite.

- satisfied: false

# src/models/garment/AutoMovieArchetypeTrousers.ts#AutoMovieArchetypeTrousers.block

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The attached cut retains the leg passages and fly below the seam. It omits the free waistband, support and top button.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The mirrored panels reverse the order of the two waistband runs beside the dart. The compiler closes each dart and fits the arc.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeTrousers.test.ts` covers the SDK contract. The jumpsuit case sews both mirrored and unmirrored darts to a sleeveless top. It checks both leg openings, armholes, neck, fly hardware and absence of waistband support.

A direct caller is `src/models/garment/AutoMovieArchetypeTrousers.test.ts`.

The attached cut uses the same `declareTrousers` construction as the failed 0.5 m thigh case. After the fork direction changed, `trouserPanels` joined the mirrored waist to a sleeveless top and retained the fly. Both forks and pocket bags lay one rise below the shirt hem in the placement case. Both jumpsuit checks passed on `211fd058ed8` with working changes. Archetypes still needs the full garment suite with the attached cut.

- satisfied: false
