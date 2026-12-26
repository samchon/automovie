# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.stop

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`stopLoose` compares the requested second with run intervals. `looseKey` matches a request by the declared body identifiers and rig part indices, independent of member order. The solver receives the matching request, the carriers' curves and any previous end state. No subject name selects a restart rule.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

In `src/internal/loose-running/stopLoose.ts`, a run ending at or before the cut is kept. Only a run whose open interval contains the cut and whose members have a matching request is played again. A previous end state wins, otherwise the run starts at its own original start. This preserves an earlier run that survived an unrelated decision.

`simulateLoose.ts` still describes its operation budget per second as a guess and uses a fixed 1/60 s for a staging of zero duration. Establish the bounds from the requested accuracy and the work of the motion, including how to evaluate the initial state without a frame interval.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

The request index in `stopLoose.ts` belongs to one call and is built only for a crossing. `playRuns.ts` and `stopLoose.ts` keep the findings on the corresponding run. Compiler `playLegs.ts` resolves omitted entries through `placeTold` before the next reading. `cutFinished.ts` chooses the original or stopped runs for each course, then `playLegs.ts` reports only the chosen findings, retaining the first by kind, segments and reason. The tests “a cut reports only the chosen intervals at the declared body, once and in order” and “a cut after renumbering takes each finding from the run actually used” in the compiler's `playLegs.test.ts` and `joinFinished.test.ts` exercise both selections and an invalid declaration beside a valid body.

The lag path still calls `AutoMoviePhysicsLooseFollowing.follow`, whose fixed passes per second are independent of the declared accuracy. Derive those passes from the motion and its tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

In `src/internal/loose-running/simulateLoose.test.ts`, “a cut isolates a missing carrier and runs only the crossing requests” calls the exported stop function on a fixed cord and a falling cuboid, varying the cuboid's scale, rotation and height and reversing the request order. It counts calls at both ends, without a matching request and across a cut, then compares the independent fall with and without a carrier error. “A cut keeps the direct simulation's first error, warning and fallback motion” checks the partial curves and the first of two duplicate findings against direct simulation.

- satisfied: true

# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.stiffen

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`stiffLoose` reads each rig's loose part kind and rest coordinates and each declared body's start and end in the schedule. It copies the point coordinates of every non-joint part identically, regardless of the body or movement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: writes for each loose part that is no joint chain one state: its rest shape at rest on the root of its body. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

A cloth or cord that should move by itself is kept rigid in its rest shape (packages/kinematics/src/internal/loose-running/stiffLoose.ts) and no finding says so. Repair: report each stiffened part.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/services/AutoMovieKinematicsLooseStopping.test.ts` checks the sheet and cord of a hinged rig over 0.5 and 4 seconds, including every rest coordinate and zero speed. The missing-carrier test in `src/internal/loose-running/simulateLoose.test.ts` checks the fixed three-point cord on a single link and the absence of a stiffened entry for the independent rigid body.

- satisfied: true

# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.moverOf

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`moverOfLoose` looks up the requested part in its rig and the list of simulated parts in the staging. It reads statements that overlap the body's lifetime and classifies how they act on that part. Physics `chooseMover` selects a mechanism from these interactions, the part kind and the author's simulation request.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: chooses simulation, lag or pose from what the author asks and states of the part. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/services/AutoMovieKinematicsLooseStopping.test.ts` checks that an unrequested sheet and cord on a hinged rig both follow by lag and that the whole body uses simulation. “A cut isolates a missing carrier and runs only the crossing requests” in `src/internal/loose-running/simulateLoose.test.ts` checks simulation for an explicitly named cord on a fixed link and a free rigid body, independent of its scale and rotation.

- satisfied: true
