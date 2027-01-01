# src/templates/architecture/AutoMovieArchetypePanelLeaf.ts#AutoMovieArchetypePanelLeaf.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypePanelLeaf.part` forwards its arguments to `src/internal/templates/AutoMovieArchetypePanel/declarePanelLeaf.ts#declarePanelLeaf`. The public call in `src/internal/templates/panel-motion/declarePanelPivot.ts#declarePanelPivot` uses this operation directly. The pivot uses the default leaf only when no supplied leaf replaces it. Width, height, thickness and hinge side define the leaf ports and opposing push faces. The shared declaration keeps symbolic sizes for Geometry to place the pivot and evaluate clearances.

- satisfied: true
