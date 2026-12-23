# src/templates/performance/play/AutoMovieMotionHumanProduction.ts#AutoMovieMotionHumanProduction.operateFilmGear

## @evidence .agents/skills/contracts/templates.md#primitive-composition

For the clapperboard, one hand keeps the slate at its place by `Reach.arm` while the other one moves the hinge by `Mechanism.drive` under a `Grip.on`; the way out is a `Base.travel` on the last phase. The boom goes through its aims in both hands by `Custody.share`, over a stand or a walk. At the camera two grips follow the bar and the ring, three drives turn the pan, the tilt and the focus, and `Trunk.head` keeps the forehead over the finder.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The slate's place, the degrees and the seconds of the clap, the aims, the shares of the talk, the moves of the camera and the place of the forehead are the author's. The direction of the pole is an `aimed` frame that the compiler reads from the speaker, turned by the constant quarter turn between the pole's length and the aimed axis. A boomed walk takes its length from the route. How high the frame of the picture reaches is not known here: the author keeps the pole above it.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `film-crew-clapperboard` asks for a stick that opens at least 15 cm, is shut within 0.15 s where it lay before, and for a body that then walks at least 1.3 m aside. `film-crew-boom-stand` and `film-crew-boom-walk` ask for both hands on the pole, for a capsule that stays above 1.75 m and is no farther than 1.8 m from the one who speaks; the first also asks for its way across. The angle of the capsule to the speaker is not judged. `film-crew-tripod-camera` asks for both hands on bar and ring, for their ways to either side and for a forehead within 13 cm of the finder. None has been played, no case lowers the body on the way out, and a tilt is not judged.
