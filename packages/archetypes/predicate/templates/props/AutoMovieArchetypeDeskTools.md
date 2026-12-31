# src/templates/props/AutoMovieArchetypeDeskTools.ts#AutoMovieArchetypeDeskTools.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` dispatches `stapler`, `rubberStamp`, `inkPad` and `fileFolder` to `src/internal/templates/desktools/declareDeskToolsPart.ts#declareDeskToolsPart`. Stapler composes base, pedestal, anvil and a hinged `arm` sub-assembly carrying magazine channel, staples and hinged `capLift` (`pressTop`, `capLift`, `push`, `magazine`, `mouth`, `rest`); rubber stamp composes rubber die, wood mount and turned handle (`grip`, `stampFace`); ink pad composes tray floor/rim, felt pad and hinged `lid` rim/top (`lid`, `padFace`, `lidEdge`); file folder composes back cover, spine, hinged `frontCover` and tab (`frontCover`, `spine`, `coverEdge`, `tabGrip`). All dimensions and offsets use symbolic `AutoMovieArchetypeMeasure` expressions, matter uses `AutoMovieArchetypeMatter`, and no legacy model or private helper is imported. The compiler and engine evaluate solids, extrusions, hinges, controls, matter and sites.

- satisfied: true
