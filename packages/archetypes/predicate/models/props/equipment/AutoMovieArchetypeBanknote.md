# src/models/props/equipment/AutoMovieArchetypeBanknote.ts#AutoMovieArchetypeBanknote.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A note is one thin slab with a pinch and an underside and top that stack. Given a measured paper, the slab is a limp sheet held at the pinch, and the compiler bends it; without one it stays stiff. No print is drawn.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, width, thickness and mass are inputs. A US one-dollar bill, whose source stands beside the record, fills the ones left out.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test lays the US note 156 by 66.3 mm, 0.11 mm thick and 1 g, and another sets one note's base on the next one's top. A case builds a note of 133 by 72 mm, another reports one without width, and `limpProps.test.ts` finds the sheet only where its paper is given. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
