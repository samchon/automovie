# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.moverOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[moverOfLoose](../../src/internal/loose-running/moverOfLoose.ts) tells whether a simulation, the lag behind the carrier or the pose of the body moves a loose thing, and from which second a simulation does. It reads the declaration and no movement, and it has no branch for an action or a rig. `AutoMoviePhysicsLooseFollowing.choose` keeps the rule itself. `moverOf` returns the mover, and says simulation when one is needed at any second of the life. The Compiler asks it in [tellWorn](../../../compiler/src/internal/staging-compilation/tellWorn.ts).

Inside the package [simulatedFrom](../../src/internal/loose-running/simulatedFrom.ts) uses the second. [simulateLoose](../../src/internal/loose-running/simulateLoose.ts) lets a request follow by its lag up to there and simulates it from there on. So a simulation runs only from the first second at which something needs forces.

[The control](../../src/services/AutoMovieKinematicsLooseStopping.test.ts) states a whole body, a cloth and a cord without a statement, and a hold that lasts all of the life. It has not run since the rule changed. Cases are missing for a relation of surfaces, a statement that only touches the life, and a grip that begins later.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

[moverOfLoose](../../src/internal/loose-running/moverOfLoose.ts) treats a timed fitting as a hold on the named sheet only. The first nonempty overlap with the lifetime starts simulation and release retains the resulting speeds. An explicit simulation still starts with the body. [fittedSupports.test.ts](../../src/internal/loose-running/fittedSupports.test.ts) checks the switch from following to simulation at a quarter second.

- Demand: reviewed and applied. A whole body, a released joint, a part that its body names and loose joints are answered without reading a statement. The control counts no read for a whole body, and a cloth in it needs one.
- Direct calculation: reviewed and applied. The kind of a statement and its begin follow from its type, its frames and its seconds.
- Solving: reviewed and not applicable. Nothing is solved or simulated here.
- Decomposition: reviewed and applied. Kinematics reads the statements and Physics decides which of them need forces. What a statement did goes on behind its end and any one that needs forces decides alone, so each call asks Physics for one kind and never for a growing list.
- Bounds: reviewed and applied. A lasting statement counts when it shares more than one second with the life and, for an influence or a cut, with the life of its frames. An impulse or a cut at one moment counts from the begin of the life up to its end, which is left out. In a life without a length a statement counts when it holds then.
- Simplification: reviewed and applied. One pass collects what acts on the part, and the walk in rising order stops at the first second that needs forces.
- Approximation: reviewed and not applicable. The answer is discrete and its second is that of the schedule.

The missing cases above are the ones that would try these bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call reads its inputs anew and keeps nothing, so an edit or its undo has nothing to rebuild. The control asks again after a hold is added and removed and expects the first answer.

[orderRequests](../../src/internal/leg-solving/orderRequests.ts) asks [simulatedFrom](../../src/internal/loose-running/simulatedFrom.ts) once for each request, after it is known what rolls, and keeps the second as `forced`. Every run of the request and a run that is stopped read it there. Only a request that was not ordered, as a direct test writes one, asks for itself. No case counts these calls yet. Playback asks for none.

- satisfied: true

# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.stiffen

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[stiffLoose](../../src/internal/loose-running/stiffLoose.ts) writes a stiff rest shape for each sheet, cord or other loose part made of points, over the life of its body. The compiler asks it in [compileStagingMotion](../../src/internal/staging-playing/compileStagingMotion.ts) for a standing motion, where nobody runs these parts. It has no branch for a rig and solves nothing.

[The control](../../src/services/AutoMovieKinematicsLooseStoppingStiffen.test.ts) `skips rigid and joint-only bodies, keeps cord/sheet rest shapes across unrelated rigs, and guards zero-length intervals` states it on a clothed rig, a pendulum with a banner and a stone. It has no result on the present tree.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Rigid bodies and loose joints are skipped before a second is read or an interval is made. The control expects no read of the seconds for a staging of rigid bodies, and one entry for each part of points.
- Direct calculation: reviewed and applied. The rest shape is copied as it is, with speeds of zero.
- Solving: reviewed and not applicable. Nothing is solved or simulated.
- Decomposition: reviewed and applied. Each body and each part is written by itself.
- Bounds: reviewed and applied. A life without a length gets a step of 1, because one stored state has no next one.
- Simplification: reviewed and applied. One plain loop makes the interval and the list only for a body that has such a part.
- Approximation: reviewed and applied. The places are stored as single precision, like every played loose part, so each number is rounded once to the nearest one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call writes its buffers once before the motion is written, and playback reads them without a solve. There is no global cache or `WeakMap`. The control compares the answer after an edit and its undo with the first one.

- satisfied: true

# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.stop

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[stopLoose](../../src/internal/loose-running/stopLoose.ts) ends the courses of loose things at a second. It keeps each run that has ended by then and runs only the one that lies across the second again, up to it. [playLegs](../../src/internal/staging-playing/playLegs.ts) asks for it where a decision ends a leg. Physics keeps the laws and the stepping behind [simulateLoose](../../src/internal/loose-running/simulateLoose.ts). No branch names an action or a rig.

The run is needed because a later run goes on from the end of an earlier one and never from its middle, and the state at the second is not stored. [The control](../../src/services/AutoMovieKinematicsLooseStopping.test.ts) states the courses that nothing crosses. [The simulation controls](../../src/internal/loose-running/simulateLoose.test.ts) state the crossing ones on cords and free bodies. None has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Without a run across the second neither the requests are read nor a simulation begins. The control expects no read of the requests there. A crossing run needs one simulation, which `a cut isolates a missing carrier and runs only the crossing requests` counts.
- Direct calculation: reviewed and applied. The crossing requests are indexed once by their members and not searched for each course.
- Solving: reviewed and applied. The unknown is the state of the loose things at the second. The run begins at the end of the run before it. Up to the second that needs forces it only follows by its lag.
- Decomposition: reviewed and applied. Things that run together are one course, and each course is ended by itself. Its findings stand beside its last run, and the course that was handed in stays as it is.
- Bounds: reviewed and applied. A request counts only where its life holds the second inside, so members that are released twice take the request of that release.
- Simplification: reviewed and applied. One loop over the runs finds the ended ones and the crossing one.
- Approximation: reviewed and applied. The stopped run is cut only where the whole run was cut, by borders that never hang on the asked second. `a body that is let go falls, and a run in two parts gives what one gives` states that rule. Its steps are those of Physics, which bounds them.

No case stops a run before, at or behind the second from which it is simulated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Ended runs are returned as the same objects. The crossing run reads the second of its request from `forced` and does not work it out again. It cannot reuse the longer run, which stores no state inside. There is no global cache or `WeakMap`, and playback reads the stopped run without a solve.

`a cut in the second release uses its own request in either order` and `a cut keeps the direct simulation's distinct errors, warning and fallback motion` in [the simulation controls](../../src/internal/loose-running/simulateLoose.test.ts) compare a stopped run with a direct one. Neither has run on this source.

- satisfied: true
