# src/templates/props/tool/AutoMovieArchetypePackingTools.ts#AutoMovieArchetypePackingTools.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/packingTools/declarePackingToolPart.ts#declarePackingToolPart`. The helper imports only `@automovie/interface` and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeFormMorph`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypePart`. For `boxCutter`, `bladeSlider` drives a real slide joint on `slider` with `blade` sliding as a coupled follower (`bladeFollowsSlider`). For `packingTapeDispenser`, `roller` and `tapeRoll` are endless hinge joints coupled by `tapeRollFollows`, and `unwound` is bound to `tapeRoll` via `AutoMovieArchetypeCoupling.unwind` (`unwoundLoss`, with channel `most: unwindSpec.most`) and drives `roll` radial thinning from `rollDiameter` to `coreDiameter` via `AutoMovieArchetypeFormMorph.part` (`follows: { solid: true, ports: true, mass: "kept" }`).

- satisfied: true
