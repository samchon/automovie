# src/models/garment/AutoMovieArchetypeUnderwear.ts#AutoMovieArchetypeUnderwear.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This declares a dressing set of a bra, briefs or boxer briefs in one colour and cloth, together with the regions each chosen layer has to cover. A layer chosen as none is left out, and with it the cover of its region; stretching the pieces onto the body is the compiler's fit.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Published pattern blocks give the shares by which the wearer's measures become pieces, and the close cut selects a second set of eases. The author states the height of the underbust, or chooses the block's own line at a sixth of the back length.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/garment/AutoMovieArchetypeUnderwear.test.ts` holds the boxer briefs' rim one rise above the hips, compares normal and close eases while the support and coverage stay equal, cuts the briefs, and ends the bra at the measured and at the block's underbust. Negative stretch, cloth sunk into the skin, an unreadable colour and impossible measures are each refused at their field. `test/src/fixtures/e2e-template-sdk/test_sdk_underwear_wear.ts` lays a bra and boxer briefs on a person's skin and finds the chest and the pelvis covered.

The cuts of the briefs and of the measured underbust are written and not run.

- satisfied: false
