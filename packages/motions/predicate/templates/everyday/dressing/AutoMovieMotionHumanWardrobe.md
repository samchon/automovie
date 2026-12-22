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
