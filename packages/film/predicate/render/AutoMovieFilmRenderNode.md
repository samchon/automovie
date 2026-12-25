# src/render/AutoMovieFilmRenderNode.ts#AutoMovieFilmRenderNode.autoMovieFlameNodeName

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the node and cue identifiers, given by the caller, decide the string or record. The drawable kind is this member's declared contract; no action or body is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

String templating and record construction; no method and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmRenderSemanticMask.test.ts` exercises `flame` with one example only. Repair: assert it through `@automovie/film` on several unrelated identifiers.

- satisfied: false

# src/render/AutoMovieFilmRenderNode.ts#AutoMovieFilmRenderNode.autoMovieEffectNodeName

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the zone and effect identifiers, given by the caller, decide the string or record. The drawable kind is this member's declared contract; no action or body is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

String templating and record construction; no method and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmRenderSemanticMask.test.ts` exercises `effect` with one example only. Repair: assert it through `@automovie/film` on several unrelated identifiers.

- satisfied: false

# src/render/AutoMovieFilmRenderNode.ts#AutoMovieFilmRenderNode.flame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the cue's id and node, given by the caller, decide the string or record. The drawable kind is this member's declared contract; no action or body is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

String templating and record construction; no method and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmRenderSemanticMask.test.ts` exercises `flame` with one example only. Repair: assert it through `@automovie/film` on several unrelated identifiers.

- satisfied: false

# src/render/AutoMovieFilmRenderNode.ts#AutoMovieFilmRenderNode.surfaceGraphic

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the track's node and surface, given by the caller, decide the string or record. The drawable kind is this member's declared contract; no action or body is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

String templating and record construction; no method and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmRenderSemanticMask.test.ts` exercises `surfaceGraphic` with one example only. Repair: assert it through `@automovie/film` on several unrelated identifiers.

- satisfied: false

# src/render/AutoMovieFilmRenderNode.ts#AutoMovieFilmRenderNode.effect

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the effect's id, zone and kind label, given by the caller, decide the string or record. The drawable kind is this member's declared contract; no action or body is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

String templating and record construction; no method and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmRenderSemanticMask.test.ts` exercises `effect` with one example only. Repair: assert it through `@automovie/film` on several unrelated identifiers.

- satisfied: false

# src/render/AutoMovieFilmRenderNode.ts#AutoMovieFilmRenderNode.autoMovieFluidSurfaceNodeName

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the fluid domain identifier, given by the caller, decide the string or record. The drawable kind is this member's declared contract; no action or body is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

String templating and record construction; no method and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member. Repair: assert it through `@automovie/film` on several domain identifiers.

- satisfied: false

# src/render/AutoMovieFilmRenderNode.ts#AutoMovieFilmRenderNode.autoMoviePopulationNodeName

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the population identifier, given by the caller, decide the string or record. The drawable kind is this member's declared contract; no action or body is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

String templating and record construction; no method and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmRenderSemanticMask.test.ts` observes it through `deriveAutoMovieSemanticMask` for the populations `guard`, `crowd` and `forest`.

- satisfied: true

# src/render/AutoMovieFilmRenderNode.ts#AutoMovieFilmRenderNode.autoMovieSurfaceGraphicNodeName

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the node and surface identifiers, given by the caller, decide the string or record. The drawable kind is this member's declared contract; no action or body is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

String templating and record construction; no method and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Public calls use two nodes, both with the surface `screen`, mostly as fixture names (`packages/render/src/internal/surface-graphics/measureSurfaceGraphicLegibility.test.ts:13`, `prepare.test.ts:94`). Repair: assert the name over unrelated node and surface identifiers.

- satisfied: false
