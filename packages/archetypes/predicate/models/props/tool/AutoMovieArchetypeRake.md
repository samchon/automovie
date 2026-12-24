# src/models/props/tool/AutoMovieArchetypeRake.ts#AutoMovieArchetypeRake.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Rake and hoe share a steel head bar and an ash handle. A rake's bar carries a comb laid level, and a hoe's a plate that falls from the bar to its edge on the ground. The compiler cuts the comb's gaps open for mass and contact, and shares the weight by volume and density.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, head width and mass are the author's inputs. Where the author states nothing else, a rake has 14 tines, the bar is 30 mm square, tines or blade reach 80 mm before it, tines are 10 mm and a blade is 3 mm thick, a blade is 100 mm high and the handle is 28 mm through; these are authored sizes. A gap is always three tines wide.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The tines work forward across the head's whole width, two hands hold the handle above the head, and the hoe stands on its blade's lower edge. A tool too short for its head is reported. `AutoMovieArchetypeRake.test.ts` drops a line through every tine and every gap of two rakes, measures both tools at an author's sizes and reports tines thicker than their bar and a blade above its head. The line first met the seam of a tine's two prisms and the comb's mass was read under one name; both readings are corrected and not run since.

- satisfied: false
