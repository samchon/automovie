# src/models/vehicles/water/AutoMovieArchetypeKayak.ts#AutoMovieArchetypeKayak.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A decked hull leaves a cockpit with a coaming, a seat on the bottom and two footbraces for one paddler. Each footbrace hangs on a rail along the hull's side and slides to the paddler's leg. The missing rudder is stated.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Hull and decks are lofts over stations that are shares of the author's length, beam and depth, and the read kayak only fills what is left out. Seat width and foot spacing follow the beam by declared laws. The compiler casts each rail to the hull's side and each brace's arm to its rail, and relations keep the braces and the seat's back off the hull.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases measure the read hull's length and beam and the seat on its bottom, slide one footbrace forward and the other back clear of the hull, build a narrower and longer kayak, and report a seat wider than its cockpit. The watercraft test reads the same size for any seed and ties the seat to its two footbraces. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
