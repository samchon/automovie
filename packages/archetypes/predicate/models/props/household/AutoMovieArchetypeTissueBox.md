# src/models/props/household/AutoMovieArchetypeTissueBox.ts#AutoMovieArchetypeTissueBox.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A carton of thin boards with an oval slot holds a solid stack, and the top tissue stands gathered in the slot on a slider. A cube carton uses its one side for length and width.

The tissue is wrong while it is drawn: it is one stiff sheet that slides straight up, and the next one does not follow it. The `@todo` at `createTissueBoxArchetype` in `src/internal/tissue-box/createTissueBoxArchetype.ts` names the limp sheet through an opening that replaces the part `tissueTip`.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Boards, slot and tissue are the author's. How many tissues are left, their gap to the boards and how the standing tissue spreads and leans are authored shares that an author replaces by a size of their own. A relation keeps the tissue out of the slot's edges, standing and fully drawn, and sums keep slot and stack inside the boards.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The tissue-box cases lead the slot downward and draw the tissue half and fully out of the long carton and fully out of the cube. An author's nearly empty box does the same. They refuse a slot longer or wider than the top, a tissue thicker or wider than the slot allows and a stack higher than the box. The own box and the relation's refusals have not run. Repair: run `src/executable/cases/tissueBoxCases.ts` in CI.

- satisfied: false
