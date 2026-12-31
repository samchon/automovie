# src/templates/props/household/AutoMovieArchetypeTissueBox.ts#AutoMovieArchetypeTissueBox.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/tissueBox/declareTissueBoxPart.ts#declareTissueBoxPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types, public `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypePart`, and the public tissue-box type. It maps authored carton, slot, stack and tissue sizes into box leaves, a loft tip or a limp sheet leaf, declares contacts with `Contact`, and wires the `tissuePull` slide between a root frame port and the tip leaf. Positions, sizes and slide stroke are symbolic `Measure` expressions passed to Geometry and the compiler; sheet yields and transformed tip sites are evaluated by those owners, and the compiler binds dimensions, resolves choices and reports invalid sizes.

- satisfied: true
