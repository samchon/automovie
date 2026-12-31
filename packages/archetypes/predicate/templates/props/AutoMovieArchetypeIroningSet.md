# src/templates/props/AutoMovieArchetypeIroningSet.ts#AutoMovieArchetypeIroningSet.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` dispatches `clothesIron` and `ironingBoard` to `src/internal/templates/ironingset/declareIroningSetPart.ts#declareIroningSetPart`. Iron composes extruded soleplate, lofted body, heel plate, bent handle, sliding `steamButton` and a hinged `dial` sub-assembly carrying `dialKnob` and `dialMark` (`grip`, `soleplate`, `heelRest`, `steamButtonPush`). Board composes extruded ironing top, rest plate, crossed tubular leg assemblies and rubber feet driven by `boardHeight` slide and follower hinges `outerFrame` and `innerFrame`, coupled via `AutoMovieArchetypeCoupling.swing` (`outerRest`) and `AutoMovieArchetypeCoupling.follow` (`innerRest`, ratio 2) (`boardTop`, `taperedNose`, `ironRest`). All dimensions use symbolic `AutoMovieArchetypeMeasure` expressions, matter uses `AutoMovieArchetypeMatter`, and no legacy model or private helper is imported. The compiler and engine evaluate solids, extrusions, lofts, hinges, slides, couplings, matter and sites.

- satisfied: true
