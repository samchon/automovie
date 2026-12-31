# src/templates/props/AutoMovieArchetypeBook.ts#AutoMovieArchetypeBook.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` forwards authored dimensions, leaf, cover, mass and colours to `src/internal/templates/book/declareBookPart.ts#declareBookPart`. The helper composes five public `AutoMovieArchetypeBlock.part` paper leaves (`backCover`, `back`, `leaf`, `front`, `frontCover`) with `AutoMovieArchetypeMatter.shared` under `totalKg` or bulk paper density (`380` kg/m³), wires three public `AutoMovieArchetypePart.hinge` joints (`hinge`, `cover`, `page`, `[0, 180]` deg) along the spine port, publishes matching `controls`, and exports `grip`, `face`, `edge`, `cover-edge` and `page-edge` via explicit assembly references. Dimensions and offsets are symbolic `AutoMovieArchetypeMeasure` expressions with no local geometry, mass or placement calculation and no legacy model or private helper import. The compiler and engine evaluate blocks, hinges, controls, matter and sites.

- satisfied: true
