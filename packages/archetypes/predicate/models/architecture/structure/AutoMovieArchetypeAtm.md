# src/models/architecture/structure/AutoMovieArchetypeAtm.ts#AutoMovieArchetypeAtm.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A cabinet with a shelf has the middle key, the card, cash and receipt slots and the screen where the maker's planning guide puts them. The key is a cap that its button joint carries on a keypad block, and each slot opens in a bezel on the cabinet's front. The cabinet's mass is required from the author. In `cabinet-and-appliance/createAtmArchetype.ts` the cabinet behind each bezel is solid, so no card or note goes in; a hollow behind each slot replaces it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The guide gives a slot's height, its depth from the shelf and its straight distance from the key. The declaration states these three, and the compiler's cast finds how far to the side the slot lies. Bezels, keypad and the key's travel are named authored values. No parameter reaches them; each becomes an input with a default.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases hold every bezel to the cabinet's front and the keypad to the shelf, find the card slot at the guide's depth, press the key to its stop and refuse a press beyond it. A test finds the screen upright on the cabinet's outer face with a 15 inch diagonal. The real screen is recessed, and the test holds the simplification that the declaration makes.

- satisfied: true
