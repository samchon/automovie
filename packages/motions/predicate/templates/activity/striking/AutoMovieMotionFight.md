# src/templates/activity/striking/AutoMovieMotionFight.ts#AutoMovieMotionFight.guard

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stance is one `AutoMovieMotionPassage.course`. Each fist is an `AutoMovieMotionStriking.guard` that arrives with the stance, and each hand shape is an `AutoMovieMotionPosture.show`.

`fightCourse` writes the beats `still`, `loads`, `passes` and `guard` with authored seconds, and the contacts of both feet between these named beats. Stance length and hip drop are declared as shares of the leg. The rear foot turns on its ball because its contact keeps the place and opens the turn.

`fistRaised` puts a palm beside the jaw by authored shares of the arm. `taken` gives each offset one name, so both hands read one value. `arrival` and `end` are the same beat, and the pose stays until the act is called off.

In `src/templates/activity/striking/AutoMovieMotionFight.test.ts`, "a stance with the %s foot ahead steps with it over the other, which turns on its ball" fails if a support or a second differs from the row. "a drawn quantity of a stance or a blow has one name wherever the act uses it, with the %s foot ahead" fails if the hands or the beats draw an offset twice, and "closing the hands sooner keeps the same step and both fists on the guard beat" if the hands retime the stance.

- satisfied: true

# src/templates/activity/striking/AutoMovieMotionFight.ts#AutoMovieMotionFight.strike

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The feet and hips are one `AutoMovieMotionPassage.course`. A blow at somebody is `AutoMovieMotionStriking.blow`, and a blow at nobody is `AutoMovieMotionReach.through` over the turning point and the end point. The fists use `AutoMovieMotionStriking.guard`, the chest `AutoMovieMotionReach.bring` once for the wind-up and once for the contact, and the elbow and the hands `AutoMovieMotionPosture.show`.

The kind of blow is a row of authored places, headings and seconds. A right foot ahead turns the row over by a declared factor. `fightCourse` selects the beats of a punch, a kick or a change of feet from the fields of the row. Its supports end and begin at beats that it names, and the count of a hip turn is the public `winding` between two authored headings.

`strikingEnd` maps the named striking part to a site of the rig. The target is the stated part of the partner or the place of the row. The speed at the contact is authored, or absent.

`turn` and `contact` are read from the blow. In the version without a partner they are its two arrivals, and `cleared` and `fistBack` count the authored return. Nothing solves the contact, times a step anew or looks for the next support. The feet, the blow and the guard share one cut.

In `src/templates/activity/striking/AutoMovieMotionFight.test.ts`, "every blow carries its own chest turns and elbow bend from the %s lead" fails if a row is changed or mirrored wrongly. "a kick of the rear foot with the %s one ahead stands on the ball of that one until the foot lands" fails if a support leaves its beat. "a %s jab hands the course clock and the named mark to the strike and then returns only the punching arm" fails if the contact is timed apart from the course. "a drawn end calls off the feet, the blow and the guard at one moment, against %o" fails if one of them draws its own end.

- satisfied: true
