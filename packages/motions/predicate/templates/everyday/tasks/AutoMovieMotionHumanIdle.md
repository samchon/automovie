# src/templates/everyday/tasks/AutoMovieMotionHumanIdle.ts#AutoMovieMotionHumanIdle.standing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.stand` carries the body, and `Fidget.over` lays the bearing and the habits of the mood on it. Bent knees come from `Trunk.crouch` on the same instants.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A mood is a preset of angles, places, shares of the hips and seconds that the author spreads and may replace. The waits between habits are ranges the compiler draws from. No default mood is chosen when a part is left out.

The rate of a swing is counted out over the author's own seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Nine cases `idle-standing-*` play each mood for six seconds and ask for soles that stay and a standing end. All but the neutral one also ask for what sets the mood apart, such as nods while listening, hips over the left foot when bored, or palms on the opposite upper arms when cold. `idle-standing-exhausted-long` lasts twelve seconds and asks for five heaves where six seconds have two. The case `idle-standing-overlaid` points an arm over the bored mood and asks for the pointing hand and the drooping lids together.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanIdle.ts#AutoMovieMotionHumanIdle.coldShiver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same standing composition is used, with hands and habits required. A fit is a habit whose swing repeats while it is held, and the rub is a habit whose hands stroke between two sites.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A fit states how many tremors it has and between which seconds it may last. The rate is not computed here. The preset's comment gives the range that follows from those numbers. How often the habits come round in a long hold is a parameter, and a hold too short for them is refused by the clock.

A fit of shivers lasts a time the compiler draws, and its nine tremors do not follow that time. Repair: when the engine repeats a movement at a rate, state the tremors a second.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `idle-cold-chilly`, `idle-cold-shivering` and `idle-cold-freezing` ask for a chest that is bent further at the far end of a tremor than between two of them, in each fit. They ask for hands in the pockets, on the upper arms, and for palms that reach the elbows in the middle of a rub. `idle-cold-long` holds twice as long with two rounds and asks for every fit of both.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanIdle.ts#AutoMovieMotionHumanIdle.seated

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Without a bearing the entered seat and feet stay as the base. With one, `Lounge.bear` carries the body on its further supports. A restless heel is `Foot.bounce`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The rate and the angle of the bounces, the posture and the supports are the author's. The function only chooses between the two bases by whether a bearing was stated.

The rate of a swing is counted out over the author's own seconds, because the engine repeats a movement by number alone. The place is tagged in `pacedCount`. Repair: when the engine repeats at a rate, declare the rate.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Six cases `idle-seated-*` play the moods on a dining chair. They ask for palms on the thighs, the chin in a palm, clasped hands or a heel that rises while the other sole stays, each for its mood. The case `idle-seated-slouch` asks for a back that bears on an armchair and for crossed feet.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanIdle.ts#AutoMovieMotionHumanIdle.leaning

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A standing `Lounge.bear` takes the wall or the counter as a support, and the bearing lies on its instants `lounging` and `leaving`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place leaned on is a frame of the author and the inclination is a stated posture. How the joints bring the back or the forearms onto that place is not worked out here.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `idle-leaning-back`, `idle-leaning-foot-on-wall`, `idle-leaning-shoulder` and `idle-leaning-forearms` ask for the leaning part in contact from `lounging` to `leaving` and for soles that stay. The second asks for a right sole at least 35 cm up that bears on the wall. The walls are places of the stage without a solid behind them.

Unproven: a lean that hangs in the air passes, since the contact is read from the declaration, and the cases are not run. Repair: put a solid wall and a counter behind the leaning parts, ask for the distance of the skin to them, and run the cases when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanIdle.ts#AutoMovieMotionHumanIdle.lying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The entered lie is the base. The face, the head and the hands come from `Fidget.over`, and one leg over the other is a `Reach.leg` goal on the ankle.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The crossing leg names a place on the other shin, and the compiler lifts and lays the leg. All turns of the head are angles of the preset.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Four cases `idle-lying-*` lie down first. They ask for closed eyes and one turn of the head when asleep, a slight smile when calm, turns to both sides and a sigh when restless, and for palms at the back of the head with the left heel past the left knee's right side when lounging. Each asks for a lying end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanIdle.ts#AutoMovieMotionHumanIdle.sofaLoungeSprawl

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A seated `Lounge.bear` puts the back on the sofa and the feet where the author wants them. The arm along the backrest is a touching hand of the bearing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function names the sites `back` and `backTopDrape` of the stated seat. The legs are places given in shares of the performer's own shank and foot, which the compiler measures.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `idle-sofa-sprawl-stretched` and `idle-sofa-sprawl-crossed` ask for the back on the sofa, the left palm on the top of the backrest and a left sole that went ahead. The two differ in the side on which the right sole lies.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanIdle.ts#AutoMovieMotionHumanIdle.curlUpWithPillow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The curled seat is `Lounge.bear` with both feet at places on the sofa. `Custody.move` brings the pillow to the chest and keeps it there with the second hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pose of the pillow is given in the frame of the sternum, twice the same, so the compiler carries it along with the trunk. No blanket is declared, and the function has none to offer.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `idle-curl-up-with-pillow` asks for both soles at least 20 cm above where they stood, for the middle of the pillow on the sternum from `lounging` to `leaving` and for a pillow still in hand at the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanIdle.ts#AutoMovieMotionHumanIdle.floorHugKnees

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The drawn-up feet and the hands around the shins are supports of one `Lounge.bear`. A chin on the knee is a `Trunk.head` goal held as long as the bearing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each hand is given the shin of the other side, and the chin the knee the author names. How far the trunk must bend to meet them is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `idle-floor-hug-knees` and `idle-floor-hug-knees-chin` sit down on the floor first. They ask for a left knee at least 20 cm higher, for each palm on the opposite shin and, in the second, for the chin on the left knee.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanIdle.ts#AutoMovieMotionHumanIdle.officeChairSwivelLean

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The performer rides the chair's seat by `Base.ride`. `Mechanism.drive` turns the swivel and, when stated, the backrest, and each turn is an entry of the bearing's clock.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every heading is measured from the entered one and stated by the author, both at the turn and after it. The function carries the last one forward as the start of the next turn.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `idle-office-chair-swivel` asks for a backrest of the chair that goes right in the first turn and left in the second, and for palms at the back of the head. `idle-office-chair-to-visitor` ends turned, and asks for a chest that still faces left there. Neither turns further than 35 degrees, so nothing is said about feet that must step.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
