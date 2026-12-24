# src/models/vehicles/land/AutoMovieArchetypeTransitBus.ts#AutoMovieArchetypeTransitBus.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A low-floor cabin has two curbside doorways, each with two leaves of which one follows the other, and rows of double seats beside an aisle. Straps, stop button and fare reader are added on request. The wheels are fixed, and neither a driver's seat nor controls are drawn.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Only the aisle's width varies, from the author or the maker's range; body, doors and mass are fixed for the 40 ft bus. Window bays and straps are declared once and repeated by the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases measure the aisle between facing cushions, place the doorways about the axles and slide both pairs of leaves 0.45 m apart. The fitted case hangs grips 250 mm under the rail and swings a strap clear. Unit tests weigh 27,750 lb and refuse a bus without aisle or seed.

- satisfied: true
