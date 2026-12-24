# src/templates/everyday/tasks/AutoMovieMotionHumanRitual.ts#AutoMovieMotionHumanRitual.signOfCross

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` takes the pad of the middle finger through four places on the performer's own body, over a `Hand.shape` that keeps the hand flat. The entered posture carries the body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The rite chooses the order of the two shoulders. An absent time is given to the compiler, as aimed timing for the touches and as the performer's transport for the way back; a stated one is used as it is.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `ritual-sign-of-cross-latin` and `ritual-sign-of-cross-byzantine` ask for the four touches in the order of each rite and for the pad of the middle finger on the forehead, the sternum and both shoulders at the instants of their names.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanRitual.ts#AutoMovieMotionHumanRitual.genuflect

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The whole act is one `Base.prepareKneelTransition` on the right knee that rises again.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The knee and the missing dwell define the act. The step, the descent, the settling and the posture are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `ritual-genuflect` asks for the step, the knee contact, the settling and the rise in their order, for a right knee that bears until the body has settled and has left the floor at the end, for a left knee that never bears and for a body that stands.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanRitual.ts#AutoMovieMotionHumanRitual.meditateAndYogaPoses

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A meditation and a seated twist require the entered seat by `Base.seat` and bring the hands by `Reach.arm` and `Hand.shape`; the twist adds a `Trunk.turn`. The warriors, the tree and the child's pose are each one `Base.support` with its contacts and a held shape of the body: a foot steps ahead and back, a sole lies on the other leg, or palms and forehead bear on the floor. The breath is a layer built by `Secondary.breath`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The exported `POSES`, `CHILDS_POSE`, `STILLNESS` and `SLOW_BREATH` are stated as authored and none of them is used unless the author passes it. The hands of a meditation are a row of the exported `MUDRAS`, on sites of the body and in shares of its arm, or the author's own. In the tree the author says where the sole lies, in hand lengths above the knee or the ankle, and how far the hip opens as a share of its own range; how far the hip and the knee bend follows from the contact. Sides are taken from a sign for the left and the right. The template fixes what makes each pose the pose it is, which is the arms overhead or level, a straight back leg and a straight standing leg.

The stance fit takes a palm on such a place and refuses a sole, so the tree does not play. Repair: the fit admits a sole on `segmentSkin`; the declaration stays.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Every held pose but the meditations on a chair and in the lap is asked to stand for the stated seconds. `ritual-meditate-jnana` and `ritual-meditate-chair` ask for the back of each hand on its knee under an open palm, with the tips of thumb and index at most 2 cm apart in the first and at least 3 cm in the second. `ritual-meditate-lap` asks for one hand in the other ahead of the belly, and `ritual-meditate-own-hands` for two palms that the author lays on the knees, the backs of the hands up. `ritual-warrior-one` and `ritual-warrior-two` ask for a foot that leaves the floor, lands at least 60 cm ahead and comes back to its place, for a front knee at 85 degrees under a thigh that is at most level, for a straight back leg, and for hands over the crown or level with the shoulders before and behind; the turned back foot is judged in the second alone. The three `ritual-tree-` cases, on a small and a tall body for the thigh and on an average one for the shank, ask for a sole within 0.3 hand lengths of the stated height on the inside of the standing leg, a knee out to the side and joined palms over the crown. `ritual-childs-pose` asks for palms and then forehead on the floor and a return to the kneel. `ritual-seated-twist` asks for the hand on the far knee, the other behind the hip and shoulders that have turned. The rate of the breath, the crossing of the legs and a seat on a cushion are not judged.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanRitual.ts#AutoMovieMotionHumanRitual.formalBowAndPrayer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A bow is a `Trunk.lean` about the hips with the hands placed by `Reach.arm`. A kneeling prayer stays on `Base.kneel`, joins the hands and nods by `Pose.add`. A prostration is one `Base.support` that sets palms and forehead down. A flame is brought to the wick by a `Reach.arm` whose effector is the burning place of the held tool, followed by a stroke of the hand when a match is shaken out. The stick of incense is set down by the shared placing of a held prop.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The exported `FORMAL_BOWS` and `PROSTRATION` are stated as authored and used only when passed. The depth of the stick in the ash is the author's, and the place it rests at is the socket lowered by that depth. Places for joined and resting hands are chosen by name from exported tables.

The way of the hips back in the two deeper bows is a share of the thigh chosen by hand to keep the weight over the feet. Repair: a lean that takes the hips back as far as balance needs replaces it.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three `ritual-bow-` cases ask for a hold of the stated length, a chest that goes down and up again at least as far as a lever of 30 cm would at that angle, and hands on the thighs, on each other or joined. The two `ritual-kneeling-prayer-` cases ask for joined palms below the chin and a head bowed 20 degrees on both knees. `ritual-prostration-mat` asks for palms and forehead on the mat, the forehead on its own place, and a return to the kneel. `ritual-light-match` and `ritual-light-lighter` ask for the burning place at most 12 mm from the wick for 0.8 seconds and away from it at the end; the shake is judged by its instants alone. `ritual-plant-incense` asks for an upright stick over the ash that stays where it was set after the hand has left. Flame, smoke and ash are not shown.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
