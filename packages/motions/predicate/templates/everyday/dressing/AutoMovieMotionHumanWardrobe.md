# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.prepareJacketSeat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` lays the jacket's `wear` socket on the performer's chest and passes its custody there. Without a named hand the same placement is declared for both sides and the holder's side is taken.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seat, the last way in, the withdrawal and the three instants are parameters. The template adds no number.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays the part alone. `handling-jacket-sleeves-in` plays it through `jacketOn`, and the test beside the file asks for the socket at the neck on the clock of the selected hand.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.jacketOn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The part of `prepareJacketSeat` on a clock of two phases, over a performer who already holds the jacket.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both lengths, the seat and the two ways of the hand are parameters. A next action may cut in from the end, which is stated in the policy.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-jacket-sleeves-in` asks for `jacketWorn` before both sleeve passages, and for the collar's socket within 17 cm of the chest's joint from then to the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.bindPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` puts the restraint on a site of the partner and closes the declared bond with it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The site, the bond with its slack, the ways of the hand and the seconds are parameters. A hand that is not named is the one that holds the restraint.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dressing-bind-wrists` binds the hands that a partner holds behind the back. It asks for the cuff on the right wrist from `placed` to the end, for both wrists within the slack of the bond after `stroke`, for custody that passes to the partner and for a hand off the cuffs at the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.coatPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` holds the jacket at the partner's collar from `collarReady` and passes it to the partner's chest at `jacketWorn`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The partner, the seat, the hold and the ways of the hand are parameters. A hand that is not named is the one that holds the jacket.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dressing-partner-coat` asks for the hand on the collar until `jacketWorn`, for the `wear` site within 17 cm of the partner's chest joint from `collarReady` on, for custody that passes to the partner and for a hand off the coat at the end. The partner stands still. Their arms going in are `thread` of their own.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The placement of `bindPartner` without a bond: one `Custody.place` onto the named site of the partner.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The accessory, its point, the site and all seconds are parameters. Without a point the accessory is laid by the place the compiler reads for it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dressing-partner-hat` asks for the hat's `wear` site on the partner's crown from `placed` to the end, for custody that passes to the partner and for a hand off the hat at the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.presentHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One goal of `Reach.arm` holds the palm in the frame of the target, over the entered base.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target and the three lengths are parameters. A side that is not named is the hand that is not dominant, by the rule the compiler reads.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dress-present-hand` asks for a hand that keeps still for two seconds and returns. The case `dress-slip-ring` plays it as the partner's part.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.slipRing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` supports the partner's forearm from below, and one `Custody.place` with a stage before the fingertip passes the ring onto the finger, aimed along it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The finger, the shares along the phalanx and the forearm, the frame before the slide, both ways of the hand and all seconds are parameters. The names of the finger's links follow from the finger and the hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dress-slip-ring` asks for `ready` before `strokeEnd`, for the right hand on the ring at `ready`, for the ring within 3 cm of the finger's knuckle from `strokeEnd` to the end, for a ring that moves with the finger afterwards, and for the left palm below the partner's wrist while it goes on.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.tipHat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Grip.on` takes the brim, moves the hat through the lifted frame and puts its `wear` socket back on the crown.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the brim, the lifted frame, the seat and the four lengths are parameters. A hat is worn on the crown, which is what the act means.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dress-tip-hat` asks for the order of the instants, for a hat that is higher at `stroke`, and for a hat back on its seat. A bow of the head is not part of the template.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressHat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` seats the hat on the crown, and one goal of `Reach.arm` lays the other palm on its own temple from the stroke to the release.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The frame before the last way, the ways and the lengths are parameters. The crown, the palm and the temples are `HEADWEAR.hat`, exported, and `dress` takes any other seat.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dress-hat` asks for the `wear` site at the crown and for the left hand at its temple at `stroke`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressGlasses

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `dressHat` with the binding of glasses: the bridge of the nose for the seat, and the other index tip at its own ear.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The frame before the last way, the ways and the lengths are parameters. The bridge, the index tip and the ears are `HEADWEAR.glasses`, exported, and `dress` takes any other seat.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dress-glasses` asks for the `wear` site at the bridge of the nose and for the left hand at its ear at `stroke`.

Broken: whether the temples of the glasses clear the ears is not asked. Repair: a promise on their tips, which the fixture has no site for.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dress

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `dressHat` and `dressGlasses` for anything worn on the head: one `Custody.place` onto the region of the item, and one goal of `Reach.arm` that steadies it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The item is one of `HEADWEAR` or a seat of its own: the region that carries it, and the surface and the region of the free hand. Everything else is a parameter.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dressing-face-mask` puts a mask on the mouth. It asks for the `wear` site there from `stroke` to the end, for the left index tip at its ear at `stroke` and for a right hand off the mask at the end. The test beside the file asks for the hat and the glasses.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressHelmet

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.overHead` with the direction `on` raises the shell above the crown, lowers it and releases both grips.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The helmet and the four lengths are parameters. The clearance over the crown is the operation's own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `helmet-put-on` asks for the order of lift, seat, release and end, for the `wear` site at the crown at the release and at the end, and for a right hand off the helmet at the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.placeOverHead

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.overHead` of the kind `neckLoop` carries the loop over the partner's head to the nape.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The loop, the partner, the side and the four lengths are parameters. A side that is not named is left to the operation.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `medal-over-head` asks for the `wear` site at the partner's nape and for a right hand off the loop, both at the end.

Broken: that the ribbon passes the ears without touching them is not asked. Repair: a promise of clearance, once a soft loop can be named in one.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.thread

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.thread` passes an arm through a sleeve, or a foot through a shoe that the opposite hand holds. The jacket of the stage is stiff. A sleeve of cloth needs the material of the opening, which `Reach.thread` takes from the author's own solve.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The kind, the garment, the side, the three lengths, the site of the opening and the site the hand holds are parameters. Without the last two the names follow from the kind and the side, as the parameters say.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`handling-jacket-sleeves-in` asks for the opening before the clearance on both arms and for a hand that travels between them. `dressing-sleeve-out` asks for a palm that comes at least 5 cm back out of the sleeve and is clear of its opening. `dressing-shoe-on` asks for the heel within 3 cm of the shoe's heel seat from `footwearWorn` to the end, and `dressing-shoe-off` for one that lies there first and is 10 cm off it at `footwearClear`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.wardrobe

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Grip.drive` takes the pull of the garment and slides it along its track to the chosen stop.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The garment, the slider's site, the side, the direction and the three lengths are parameters. The pull starts at the travel the garment displays, which the compiler reads.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `dressing-close-zip` and `dressing-open-zip` ask for a hand on the slider from `zipHeld` to `strokeEnd`, for a slider that goes at least nine tenths of its track up or down, and for a hand off it at the end. The tests beside the file ask for a refusal with no slider, with a load in the hand and with a planted hand.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.drapeCoatPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` carries the coat over the head and onto the shoulders with the second hand as its support, and hands it to the partner as a worn piece. The pats are goals of `Reach` in one `handPhrase`, and the rest of the body comes from the shared body layer. The coat is a stiff piece.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both holds, both places of the coat, the last way down, the way of the hands off the coat, the pats and all seconds are parameters. Nothing stands in for an omitted one: without pats or a body layer those movements are absent.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `wardrobe-drape-coat` asks for the order of the instants, for the left hand on its shoulder seam from `gathered` to `drapedLeft`, for a coat above the partner's crown at `raised`, for the straight way down at least 35 cm, for custody that passes from the first performer to the partner, and for both palms on the partner's shoulders at the pat.

Broken: whether the coat stays clear of the partner's ears is not asked. Repair: a promise of clearance between a worn piece and the head.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.donSocksGlovesBelt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The sock is a `Base.support` that takes the foot off the floor and back, one goal of `Reach.leg` that lays the ankle across the other thigh, and goals of `Reach` at the toes, the heel and the shin. The glove on is one `Custody.place` over the shown hand with touches of the other index, and off it is one `Grip.on` by the fingertip. The belt is one `handPhrase` round the waist. A soft sock and a soft strap in the scene are led by the hands that hold their places.

Broken: a strap hangs by its first anchor once the hands let go and does not stay in the buckle. Repair: an anchor of a soft thing that begins at an instant, which the engine lacks. The place that waits is tagged in the source.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the way, the bend of the trunk, the place of the ankle, the height of the cuff, the places of the glove, the places of the hands about the waist and all seconds are parameters. `SOCK_BEND` and `WAIST` are exported and stated as authored. Without a place of its own the ankle lies half a hand from the other knee, as the parameter says. Taking a sock or a belt off runs through the same places in the reverse order.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `wardrobe-sock-on` and `wardrobe-sock-off` ask for the order of the places, both index pads near the toes, the heel and the shin, a sole 20 cm up at the heel and down again, a foot off the floor between with its ankle within 25 cm of the other knee, and a performer who stays on the seat. `wardrobe-soft-sock-on` and `wardrobe-soft-sock-off` ask for both hands on the cuff of a soft sock from the first place to the last. `wardrobe-glove-on` asks for a glove 20 cm from the wrist at first and within 2 cm of it from `gloveWorn` on, for the other hand on the cuff until then and off it at the end, and for its index within 3 cm of each knuckle. `wardrobe-glove-off` asks for the grip on the fingertip and for a glove at least 18 cm off the wrist at `gloveOff`. `wardrobe-belt-on` and `wardrobe-belt-off` ask for the order, for both hands behind the back and before the belly, for 12 cm between them behind, and for the leading hand outside its hip. `wardrobe-soft-belt-on` and `wardrobe-soft-belt-off` ask for a strap that one hand holds to the back and the other from there.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.donBackpackOrBag

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A pack goes on by `Custody.place` and comes off by `Grip.on`, and each arm goes through its strap by `Reach.thread`. The hands on the straps are goals of `Reach`, and the shrug and the lean are layers of the pose. A bag with a strap is one handled beat, held or taken, with a stop on the way and a place to end.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The openings, the places on the way and on the body, the last way, the shrug, the lean and all seconds are parameters. An omitted shrug or lean is absent. The arm that does not lead is the other one of `lead`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `wardrobe-backpack-on` asks for the order of the instants, for the handle in the left hand until the leading arm is through, for a pack behind the breastbone from `packWorn` on, for shoulders that rise at `settled`, and for both hands on the straps and then off them. `wardrobe-backpack-off` asks for the order, for the handle in the hand from `bagTaken` to `bagPlaced`, and for a pack behind the body first and before it at last. The cases `wardrobe-bag-shoulder-on` and `wardrobe-bag-crossbody-on` ask for a strap within 3 cm of the shoulder after `bagPlaced`, and for the second one above the crown before. Those with `off` ask for the strap in the hand on the way, the stated seconds and a bag before the body at the end. That the arms pass inside the straps is left to the engine's own judgement of the threading.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
