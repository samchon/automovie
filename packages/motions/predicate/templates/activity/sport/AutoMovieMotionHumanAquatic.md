# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.swim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.swim` is the whole action, and every phase of the clock takes its length from that operation between one stroke event and the next. Longer programs reuse it: `surfaceInPlace` and `butterfly` are calls of it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stroke's name, the water plane, the number of cycles, an optional turn, a manner and an optional rhythm are declared. A named stroke takes its cadence and joints from the compiler. For `treadWater` without a rhythm the template declares `EGGBEATER`: a period and joint angles over one cycle, from the studies named above that constant.

Broken: `EGGBEATER` states joint angles, measured on trained swimmers and played on every body. The compiler has no body in a fluid, so nothing else can move or carry the swimmer. Repair: when lift, drag and buoyancy act on a body, declare the paths of the feet and hands relative to the trunk and leave the joints and the height to the compiler.

- satisfied: false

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

It is a call of `swim` with the kind fixed, so a rescue or a conversation in deep water asks for treading by its own name. The kick and the scull are one operation on one clock.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The plane and the cycles are passed on. The caller may declare the rhythm. Otherwise `EGGBEATER` states it: the leg angles are two sines fitted to the published curves of twelve water polo players, and the elbow follows the published angles of ten sculling swimmers.

Three values of the arms are derived or estimated, not measured. The turn of the upper arm, 1 to 74 degrees outward, follows from the wrist's published travel and a forearm of 0.146 of the stature, and neglects the elbow's own travel. Its 25 degrees from the side follow from level forearms. The full pronation is an authored estimate of palms toward the bottom. The changing pitch of the hands is not declared.

Broken: the rhythm is a table of joint angles for one kind of body, and the swimmer's height is held, not carried. The missing capability is a body in a fluid. Repair: when lift, drag and buoyancy act on a body, replace `EGGBEATER` in `AutoMovieMotionHumanAquatic.ts` by paths of the feet and hands relative to the trunk.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The unit tests ask for the measured cycle time, knees that bend in opposite phases and a caller's rhythm that replaces the kick. The case `swim-tread-water` asks for a head above the plane through the second cycle, one bent knee while the other is straight at its start and the reverse at its half, and an immersed end.

Unproven: the tests and the case in `swimFeatures.ts` are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.floating

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the float of `surfaceInPlace`, the rest between strokes in a longer swim.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template fixes the kind and passes the plane and the cycles. How the body lies and settles in the water is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `swim-floating` checks an immersed end after two cycles. A supine body and a face above the plane are not asked.
