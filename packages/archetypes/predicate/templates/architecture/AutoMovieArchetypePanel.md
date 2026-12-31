# src/templates/architecture/AutoMovieArchetypePanel.ts#AutoMovieArchetypePanel.leaf

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`leaf` delegates once to `src/internal/templates/AutoMovieArchetypePanel/declarePanelLeaf.ts#declarePanelLeaf`, which composes public `AutoMovieArchetypeBlock.part`, `AutoMovieArchetypePart.leaf`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeContact.point` declarations. Width, height, thickness, hinge side, material, weight and drawing pass unchanged; the hinge and guide facing frames follow the authored side, and no placement, mass or clearance is computed. The geometry, mass and compiler owners evaluate the leaf and its push sites. `src/templates/architecture/AutoMovieArchetypePanel.test.ts` covers leaf capabilities; execution and independent review remain unverified here.

- satisfied: true

# src/templates/architecture/AutoMovieArchetypePanel.ts#AutoMovieArchetypePanel.pivot

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`pivot` delegates once to `src/internal/templates/AutoMovieArchetypePanel/declarePanelPivot.ts#declarePanelPivot`, which declares a default shared-interface frame or uses the caller-supplied frame and leaf unchanged, then joins them with public `AutoMovieArchetypePart.hinge` using the authored range. The opening size, thickness, hinge side, range and optional supplied parts pass straight through; no fit, guide gap or return-spring solve occurs here. The compiler, geometry and physics owners evaluate the joint, passage and push site. `src/templates/architecture/AutoMovieArchetypePanel.test.ts` covers pivot capabilities and mirrored use; execution and independent review remain unverified here.

- satisfied: true

# src/templates/architecture/AutoMovieArchetypePanel.ts#AutoMovieArchetypePanel.doubleSwing

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`doubleSwing` delegates once to `src/internal/templates/AutoMovieArchetypePanel/declarePanelDoubleSwing.ts#declarePanelDoubleSwing`, which composes a shared-interface frame with caller-supplied or primitive panel leaves and two public `AutoMovieArchetypePart.hinge` joins. Opposite travel limits use a public `AutoMovieArchetypeMeasure.product` negative expression; authored opening width, leaf height, thickness and swing pass unchanged without local geometry or clearance checks. The compiler, geometry and physics owners evaluate both hinges, controls and contacts. `src/templates/architecture/AutoMovieArchetypePanel.test.ts` covers double-swing joins, controls and push sites; execution and independent review remain unverified here.

- satisfied: true

# src/templates/architecture/AutoMovieArchetypePanel.ts#AutoMovieArchetypePanel.slide

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`slide` delegates once to `src/internal/templates/AutoMovieArchetypePanel/declarePanelSlide.ts#declarePanelSlide`, which composes a shared-interface rail frame, a caller-supplied or primitive panel leaf, a public `AutoMovieArchetypePart.slide` join with the authored travel limit, and passage/push exports. Width, height, thickness, travel, material and supplied parts pass straight through; no movement, fit or clearance is evaluated here. The compiler, geometry and physics owners evaluate the joint and passage. `src/templates/architecture/AutoMovieArchetypePanel.test.ts` covers slide joins, controls and push sites; execution and independent review remain unverified here.

- satisfied: true

# src/templates/architecture/AutoMovieArchetypePanel.ts#AutoMovieArchetypePanel.cutProfile

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`cutProfile` delegates once to `src/internal/templates/AutoMovieArchetypePanel/declarePanelCutProfile.ts#declarePanelCutProfile`, which emits the authored `{ type: "rectangle", width, height, sill? }` cut value with symbolic measures and invalid values unchanged. It performs no clamping, bounds ordering or placement; the wall-opening compiler consumes and validates the cut in the mounting plane. `src/templates/architecture/AutoMovieArchetypePanel.test.ts` checks ordinary, symbolic and faulty cuts; execution and independent review remain unverified here.

- satisfied: true
