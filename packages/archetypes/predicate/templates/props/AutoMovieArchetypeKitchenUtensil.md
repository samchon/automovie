# src/templates/props/AutoMovieArchetypeKitchenUtensil.ts#AutoMovieArchetypeKitchenUtensil.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` dispatches `peeler`, `grater`, `rollingPin`, `spatula`, `whisk` and `tongs` to `src/internal/templates/kitchenutensil/declareKitchenUtensilPart.ts#declareKitchenUtensilPart`. Peeler composes eased handle, bent arms, slotted blade and optional `swivel` hinge; grater composes perforated `grateFace` extrusion with symbolic grid holes, back, sides, top and bent `topGrip`; rolling pin composes endless `roll` barrel with rolling `band`, inner rod and turned handles; spatula composes handle, angled neck and slotted trapezoidal blade extrusion; whisk composes handle and circle-course wire loops (`least: 1`); tongs compose spring arc and coupled `leftArm`/`rightArm` hinges (`AutoMovieArchetypeCoupling.follow`). All dimensions and hole offsets use symbolic `AutoMovieArchetypeMeasure` expressions, matter uses `AutoMovieArchetypeMatter`, and no legacy model or private helper is imported. The compiler and engine evaluate solids, extrusions, hinges, bands, couplings, matter and sites.

- satisfied: true
