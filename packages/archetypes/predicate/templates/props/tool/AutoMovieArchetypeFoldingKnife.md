# src/templates/props/tool/AutoMovieArchetypeFoldingKnife.ts#AutoMovieArchetypeFoldingKnife.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/foldingKnife/declareFoldingKnifePart.ts#declareFoldingKnifePart`. The helper imports only `@automovie/interface` and public `AutoMovieArchetypeBlade`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeFinish`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypePart`. It applies `shape.shoulder`, `shape.spine`, `shape.edge`, `shape.tip`, `shape.blunt` and `shape.grind` through `AutoMovieArchetypeBlade.single`, finishes the handle with `AutoMovieArchetypeFinish.eased`, wires the `blade` control to a real `[0, 180]` hinge joint, exposes `grip`, `tip`, `stud` and `studPush` contacts, forwards `handle.grip` when `params.scales` is supplied, and adds `draw.limits` for `blade`, `handle` and `width`. Geometry and the compiler evaluate solids, hinges, bounds and findings without local solving or stores.

- satisfied: true
