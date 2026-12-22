# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.swim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.swim` is the whole action, and every phase of the clock takes its length from that operation between one stroke event and the next. Longer programs reuse it: `surfaceInPlace` and `butterfly` are calls of it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only the stroke's name, the water plane, the number of cycles, an optional turn and a manner are declared. The cadence, the limb paths and the drift through the water are the compiler's swim law, so no second is written here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `swim-treadWater` and `swim-frontCrawl` check that three cycles begin in order and that the swimmer ends immersed. The other strokes, the distance swum and the breathing are not asked.

# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.doubleScull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The crew's operations come whole from `AquaticCrew.prepareScull`, and three cues name the catch, the extraction and the next catch as events of the hull. Both rowers of a composition hang their clocks on those cues.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hull, stations, rowed interval and the index of the stroke are given. The next catch is that index plus one, and the paths of the seats, oars and bodies stay with the hull's drive and the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case rows this boat. One has to ask that both blades of each rower enter at `catch` and leave at `extraction`, and that the two rowers stay on their seats and handles.

# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.surfaceInPlace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is a call of `swim` for an author who thinks of a bout on the spot: the kind, the plane and the cycles are renamed and nothing is added.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three members are passed on unchanged. No course is declared, and whether a stroke travels is for the compiler's swim law.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `swim-surface-in-place-frontCrawl` and `swim-surface-in-place-falter` check only an immersed end. That the swimmer stays near the entry point is not asked.

# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.treadWater

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names one technique of `surfaceInPlace`, so a rescue or a conversation in deep water asks for treading by its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template fixes the kind and passes the plane and the cycles. The sculling hands and the kick are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `swim-tread-water` checks an immersed end after two cycles. An upright body and a head above the plane are not asked.

# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.floating

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the float of `surfaceInPlace`, the rest between strokes in a longer swim.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template fixes the kind and passes the plane and the cycles. How the body lies and settles in the water is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `swim-floating` checks an immersed end after two cycles. A supine body and a face above the plane are not asked.
