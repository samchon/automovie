# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.prepareJacketSeat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` lays the jacket's `wear` socket on the performer's chest and passes its custody there. Without a named hand the same placement is declared for both sides and the holder's side is taken.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seat, the last way in, the withdrawal and the three instants are parameters. The template adds no number.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays the part alone. The test beside the file asks for the socket at the neck on the clock of the selected hand, and the case `handling-jacket-sleeves-in` plays it through `jacketOn`.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.jacketOn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The part of `prepareJacketSeat` on a clock of two phases, over a performer who already holds the jacket.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both lengths, the seat and the two ways of the hand are parameters. A next action may cut in from the end, which is stated in the policy.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-jacket-sleeves-in` asks for `jacketWorn` before both sleeve passages. It does not ask where the collar lies.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.bindPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` puts the restraint on a site of the partner and closes the declared bond with it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The site, the bond with its slack, the ways of the hand and the seconds are parameters. A hand that is not named is the one that holds the restraint.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for a wrist bond that remains after the carrying hand has let go. A case has to ask for both wrists within the slack after `stroke`.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.coatPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` holds the jacket at the partner's collar from `collarReady` and passes it to the partner's chest at `jacketWorn`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The partner, the seat, the hold and the ways of the hand are parameters. A hand that is not named is the one that holds the jacket.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for a partner who takes the jacket after the collar is ready. A case has to ask that the partner's arms go into the sleeves between the two instants.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The placement of `bindPartner` without a bond: one `Custody.place` onto the named site of the partner.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The accessory, its point, the site and all seconds are parameters. Without a point the accessory is laid by the place the compiler reads for it.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for a partner who takes the ring at `stroke`. A case has to ask for the accessory on the site at the end and for a hand clear of it.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.presentHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One goal of `Reach.arm` holds the palm in the frame of the target, over the entered base.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target and the three lengths are parameters. A side that is not named is the hand that is not dominant, by the rule the compiler reads.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dress-present-hand` asks for a hand that keeps still for two seconds and returns, and refuses until its target is supplied. The case `dress-slip-ring` plays it as the partner's part.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.slipRing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` supports the partner's forearm from below, and one `Custody.place` with a stage before the fingertip passes the ring onto the finger, aimed along it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The finger, the shares along the phalanx and the forearm, the frame before the slide, both ways of the hand and all seconds are parameters. The names of the finger's links follow from the finger and the hand.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dress-slip-ring` asks for `ready` before `strokeEnd`, for the right hand on the ring at `ready`, and for a ring that moves with the finger afterwards. The support under the forearm is not asked.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.tipHat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Grip.on` takes the brim, moves the hat through the lifted frame and puts its `wear` socket back on the crown.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the brim, the lifted frame, the seat and the four lengths are parameters. The crown as the place of the hat stands in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dress-tip-hat` asks for the order of the instants, for a hat that is higher at `stroke`, and for a hat back on its seat. It refuses until the hat and its frames are supplied. A bow of the head is not part of the template.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressHat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` seats the hat on the crown, and one goal of `Reach.arm` lays the other palm on its own temple from the stroke to the release.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The frame before the last way, the ways and the lengths are parameters. The crown, the palm and the temples are the binding of a hat, a constant of the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dress-hat` asks for the `wear` site at the crown and for the left hand at its temple at `stroke`. It refuses until the hat is supplied.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressGlasses

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `dressHat` with the binding of glasses: the bridge of the nose for the seat, and the other index tip at its own ear.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The frame before the last way, the ways and the lengths are parameters. The binding is a constant of the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dress-glasses` asks for the `wear` site at the bridge of the nose and for the left hand at its ear at `stroke`. It refuses until the glasses are supplied. Whether the temples of the glasses clear the ears is not asked.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dress

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same parts as `dressHat` and `dressGlasses`. The item picks which of the two bindings is used.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The item is a choice of the author between two stated bindings. Everything else is a parameter.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays this name. The test beside the file asks for each item that it passes from the carrying hand to the head at `stroke`.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressHelmet

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.overHead` with the direction `on` raises the shell above the crown, lowers it and releases both grips.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The helmet and the four lengths are parameters. The clearance over the crown is the operation's own.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `helmet-put-on` asks for the order of lift, seat, release and end, for the `wear` site at the crown at the release and at the end, and for a right hand off the helmet at the end. It refuses until the helmet is supplied.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.placeOverHead

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.overHead` of the kind `neckLoop` carries the loop over the partner's head to the nape.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The loop, the partner, the side and the four lengths are parameters. A side that is not named is left to the operation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `medal-over-head` asks for the `wear` site at the partner's nape and for a right hand off the loop, both at the end. That the ribbon passes the ears without touching them is not asked.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.thread

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.thread` passes an arm through a sleeve, or a foot through a shoe that the opposite hand holds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The kind, the garment, the side and the three lengths are parameters. The names of the openings and of the hand's site on a shoe follow from the kind and the side.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `handling-jacket-sleeves-in` asks for the opening before the clearance on both arms and for a hand that travels between them. The way out of a sleeve and both ways of a shoe are not played by a feature case.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.wardrobe

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Grip.drive` takes the pull of the garment and slides it along its track to the chosen stop.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The garment, the side, the direction and the three lengths are parameters. The pull starts at the travel the garment displays, which the compiler reads.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The tests beside the file ask for a zip that starts at the displayed travel and ends at its own stop, and for a refusal with no slider, with a load in the hand and with a planted hand.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.drapeCoatPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` carries the coat over the head and onto the shoulders with the second hand as its support, and hands it to the partner as a worn piece. The pats are goals of `Reach` in one `handPhrase`, and the rest of the body comes from the shared body layer. The cloth is not moved.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both holds, both places of the coat, the last way down, the way of the hands off the coat, the pats and all seconds are parameters. Nothing stands in for an omitted one: without pats or a body layer those movements are absent.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `wardrobe-drape-coat` asks for the order of the instants, for the left hand on its shoulder seam from `gathered` to `drapedLeft`, for a coat above the partner's crown at `raised`, for the straight way down at least 35 cm, for custody that passes from the first performer to the partner, and for both palms on the partner's shoulders at the pat. Whether the coat stays clear of the partner's ears is not asked.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.donSocksGlovesBelt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The sock is a `Base.support` that takes the foot off the floor and back, with goals of `Reach` at the toes, the heel and the shin. The glove on is one `Custody.place` over the shown hand with touches of the other index, and off it is one `Grip.on` by the fingertip. The belt is one `handPhrase` round the waist. The cloth of the sock and the strap of the belt are not moved.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the way, the shape of the leg, the height of the cuff, the places of the glove and all seconds are parameters. The shape in `SOCK_POSTURE` is exported and stated as authored. The places of the hands on the belt are authored constants in body measures. Taking a sock or a belt off runs through the same places in the reverse order.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `wardrobe-sock-on` and `wardrobe-sock-off` ask for the order of the places, both index pads near the toes, the heel and the shin, a sole 20 cm up at the heel and down again, a foot off the floor between, and a performer who stays on the seat. `wardrobe-glove-on` asks for a glove 20 cm from the wrist at first and within 2 cm of it from `gloveWorn` on, for the other hand on the cuff until then and off it at the end, and for its index within 3 cm of each knuckle. `wardrobe-glove-off` asks for the grip on the fingertip and for a glove at least 18 cm off the wrist at `gloveOff`. `wardrobe-belt-on` and `wardrobe-belt-off` ask for the order, for both hands behind the back and before the belly, for 12 cm between them behind, and for the leading hand outside its hip.

# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.donBackpackOrBag

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A pack goes on by `Custody.place` and comes off by `Grip.on`, and each arm goes through its strap by `Reach.thread`. The hands on the straps are goals of `Reach`, and the shrug and the lean are layers of the pose. A bag with a strap is one handled beat, held or taken, with a stop on the way and a place to end.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The openings, the places on the way and on the body, the last way, the shrug, the lean and all seconds are parameters. An omitted shrug or lean is absent. The arm that does not lead is the other one of `lead`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `wardrobe-backpack-on` asks for the order of the instants, for the handle in the left hand until the leading arm is through, for a pack behind the breastbone from `packWorn` on, for shoulders that rise at `settled`, and for both hands on the straps and then off them. `wardrobe-backpack-off` asks for the order, for the handle in the hand from `bagTaken` to `bagPlaced`, and for a pack behind the body first and before it at last. The cases `wardrobe-bag-shoulder-on` and `wardrobe-bag-crossbody-on` ask for a strap within 3 cm of the shoulder after `bagPlaced`, and for the second one above the crown before. Those with `off` ask for the strap in the hand on the way, the stated seconds and a bag before the body at the end. That the arms pass inside the straps is left to the engine's own judgement of the threading.
