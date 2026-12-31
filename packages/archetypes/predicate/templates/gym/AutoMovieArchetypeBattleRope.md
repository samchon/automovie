# src/templates/gym/AutoMovieArchetypeBattleRope.ts#AutoMovieArchetypeBattleRope.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareBattleRopePart.ts#declareBattleRopePart`. That helper passes authored inputs and defaults (`length`, `diameter`, `massKg`, `height`, `post`, `spread`, `slack`, `hand`, `handleDiameter`) into `AutoMovieArchetypeDraw.draw` with `BATTLE_ROPE_DRAW` and binds them onto `AutoMovieArchetypePart.use` inside `AutoMovieArchetypePart.assemble`, exporting the child assembly via `forwarded`. Inside `ropeOnPost`, `declareStandingBodies` emits the `anchor` body with `bight` solid and `anchor` point site, symmetric `left`/`right` chains of `Swung`, `Aimed`, `Twisted` and `Handle` bodies joined by three endless hinges (`Swing`, `Aim`, `Twist`) and one slide (`Draw` over `[-pay, gather]`), two `lines` runs (`rope-left`, `rope-right`), `leftGrip`/`rightGrip` span sites, `dressOf(STRENGTH_DRESSES.battleRope, ...)` drawings and one `declareMirrorSymmetry` entry with opposed swing and twist joints. No rope length solving, slack math or travel validation runs locally; `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics` solve the `BATTLE_ROPE_DRAW` constraints, joint ranges, line geometry and mass allocation.

- satisfied: true
