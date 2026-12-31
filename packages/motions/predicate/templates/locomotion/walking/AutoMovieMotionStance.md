# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.still

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares a body that stands on both feet. It is one call of the public `AutoMovieMotionContact.bear` with the heels and toe pads as its four ends, the authored duration and, where `balanced` asks for it, the body whose weight stays over them.

`foothold` gives each end the frame of its site as it was held at `stood`, and the directions of `foothold.HOLDS`. That is a reference and not a sampled place. Without `stood` the frames refer to the begin of `bear`, and a stated one is named once by `sharedMoment` for all four. The pose is `UNSTATED`, so nothing is asked of the joints.

The bounds of the holds are fixed values: 12° and 8° for the ends of a foot, 10° for the toe pads. `everydayCases.ts` stands with it. `AutoMovieMotionStance.test.ts` gives the standing moment a drawn offset and expects all four parts of both feet to be held at it under one name. The Stance suites have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.into

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares a body that takes a stance foot by foot. The author gives the place of each foot that goes, which one is first, the lift, the seconds and the final hips and chest. The result is one `AutoMovieMotionPassage.course`.

`stanceWays.into` lists the beats in the authored order: the weight goes over the other foot, the foot lifts, it lands, and `stance` closes. The lift sets out at the release of its own foot. The place half way is the authored shift times a declared 0.5. A side without a place keeps its contacts, and with no side given the balance runs on to `stance`. The heel that goes second is released when the first foot has landed, which is a name in the contact and not a search for a free moment.

Where the hips and the chest follow one shift, `sharedNumber` names it for both, and a stated chest stays independent. The arms are left to whatever leads the hands, as the comment in the source says. The spreads of the goals are the fixed shares of `spreadsOf`.

`footholdCases.ts` calls it, and the exercises share `stanceWays`. Earlier runs missed the transfer of both feet by 14.5004 mm of support at 1.63 s and by 121.040 mm at a contact at 2.35 s. That is open between Motions data and Kinematics, and no later run has settled it. `AutoMovieMotionStance.test.ts` reads one name for a drawn lift of both feet and for a drawn place of the hips that the chest follows. The suites have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.step

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares one step after which the weight lies between both feet. The author gives the side, the place, five durations, the lift, how far the hips sink and the two shares of the weight. The result is one `AutoMovieMotionPassage.course` with the beats `still`, `loads`, `passes`, `plants` and `over`.

Both halves of the swing carry the same `swings` with a declared factor of 0.5, so a drawn duration is read once and halved by the compiler. At `plants` and `over` the weight is asked over a public `between` frame. Its weights are the authored share and the declared complement to 1, and `sharedNumber` keeps the two from drawing apart. `sinks` gets its sign the same way.

The foot leaves at `loads` and bears from `plants`, where the heel behind is released. These are names of beats. No contact is found or moved here, and the lengths are shares of a leg that the compiler measures.

`strideWay.ts` steps with it. Earlier CI failed the case that measures the lift and the sinking of one step. `AutoMovieMotionStance.test.ts` draws the place, the sinking and both shares and expects a name of its own for each. The suites have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.tap

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares a foot that taps with its toes or its whole sole while the other one bears. It composes three public calls: `AutoMovieMotionPassage.course` takes the weight over the other foot, `AutoMovieMotionPassage.repeat` lifts and taps in every pass, and a second `course` comes home.

The template states only instants beside them. `still`, `over`, `home` and `end` refer to beats of the parts, and with `numbered` there is one alias for each position and pass, listed up to `count`. An alias adds no motion.

The pass lasts `cycle`, and for a sole `cycle` plus `rests`, as a declared `sum` that also serves as the total of the shares. The lift comes at a declared half of the cycle. With the toes the heel bears `heelShare` and the other foot its complement in one `between` frame. Which foot parts stay down follows from the authored `with` and `side`. The spread of the lifted joint is fixed at 0.011 leg lengths and 10°.

`emoteCases.ts` and `restlessCases.ts` use it. Earlier CI missed the contact `touch0` of a varied toe tap by 8.859 mm near 0.773 s, which is open in Kinematics. `AutoMovieMotionStance.test.ts` draws the cycle together with the rest of a sole or the share of a heel and expects one name for each. The suites have not run on this revision, and independent review is outstanding.

- satisfied: true
