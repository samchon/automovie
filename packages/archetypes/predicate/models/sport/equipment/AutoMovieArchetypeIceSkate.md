# src/models/sport/equipment/AutoMovieArchetypeIceSkate.ts#AutoMovieArchetypeIceSkate.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A boot of sole, wall, toe cap and ankle shell stands on two holders over one runner. The runner is rockered along its length and ground hollow, so the skate touches the ice with two edges, each a site of its own. The ankle shell leans forward on a hinge.

What is missing: the shell leans as one stiff piece and lifts off the heel, where leather bends. The joint `ankle` in `declareIceSkate.ts` waits for a wall that yields, as its tag there says.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Rocker and hollow are radii, and the compiler evaluates how far each arc rises from the law that names them. The lengths of runner and boot are those of one size in a maker's guide unless the author gives others, and every other measure is a dimension of the skate too. Each part stands on the one below it by a connection.

Sole, wall and ankle shell share the arc round the heel. Named relations on the finished shapes keep the shell on the wall and the toe cap clear of it at both ends of its lean, the holders clear of each other and both of them under the boot.

What is hidden: a row in `createIceSkateArchetype.ts` still compares sizes for the holders along the runner. A relation for a part that straddles a narrower one replaces it, as its tag says.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

One case holds the listed size to its two lengths, with both edges on the ice and the hollow between them at its depth. Another builds a longer skate of an author's sizes and measures runner, boot, edges and rocker. The leaned shell is followed to the end of its travel, and nine skates whose parts leave no room for each other are reported, each for its own reason.

What is unproven: `glidingCases.ts` has not run since the runner was ground, the boot hollowed and its heel rounded; a run that passes repairs this section.

- satisfied: false
