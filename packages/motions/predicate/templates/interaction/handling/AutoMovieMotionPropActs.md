# src/templates/interaction/handling/AutoMovieMotionPropActs.ts#AutoMovieMotionPropActs.release

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Previously an immediate opening assigned the stance base an empty interval. `src/internal/statement/leading.ts` now gives `stood` the interval from `open` to `end` for a literal zero. For a symbolic release it declares `atCoincidence` with the same end and lets `posed` omit the approach when the two instants coincide. A positive hold still gives the base the interval from `begin` to `open`. The moving wrist cases do not establish this immediate transition with a nonempty base.

`release` gives `lets` once to `Contact.hold` from `begin`. The grip supplies both frames, freedoms and release edge, including any separation speed. The public `open` aliases `way/holds/end`. `src/internal/statement/stood.ts` places the stance at that release and its joint base through the approach. With `opens`, `Posture.show` starts there and applies the authored bends at their own arrival. A null opening adds no finger goal. `follows` times `end` from `open` using exact seconds, an instant reference or a reach preference. It does not wait for the finger goal.

`src/internal/statement/act.ts` leaves planned moments and `borne` outside the cuttable `way`. A staying bearing runs to `end`, an explicit bearing retains its own interval, and the grip belongs to the interrupted group. The compiler determines the release state from the played motion and the grip edge. Neither a free-flight path nor a sampled wrist velocity enters the declaration.

`AutoMovieMotionPropActs.test.ts` plays release at 0 and 2 m/s with `opens` null and a release at rest with `opens` set, and reads a compiled stance bearing. `AutoMovieMotionPropActs.manner.test.ts` checks free fall through `checkVaried` (both seeds, fresh replay, two table rows).

`AutoMovieMotionPropActs.test.ts` calls `assertActJoins` for the member and cube at `open`, the opening posture’s arrival and `end`.

Earlier CI passed all 11 cases in the two cited Motions test files. Those results predate the current test changes.

The release cases at 0 and 2 m/s measure the thing along its played path. It stands still before `open` and has the stated speed straight up right after it, within 0.0101 m/s. Both previously passed. Motions still needs a passing full run.

The moving wrist case in `AutoMovieMotionPropActs.test.ts` compares the half-second hold with its consuming release at the same instant. It checks the held and free placements and the ball position and velocity on both sides of release, including recovery to 0.75 s. Free fall alone could hide an early release. `AutoMovieMotionPropActs.manner.test.ts` follows each grip to its own opening and checks both sides of the release and recovery. These changes await execution and review.

`carryingCases.ts` starts `lets` at 0.4 s, holds for 0.1 s and gives the fingers 0.12 s to open. The staged drop must distinguish separation at the half-second mark from completion of the opening.

`AutoMovieMotionPropActs.test.ts` interrupts the moving wrist at 0.25 s, ahead of the 0.5 s opening. The ball must keep 0.25 m/s along z on both sides and the grip must end once at the interruption.

Compare the released centre in the initial grip frame within 0.5% of the original ball diameter or cube edge. Check size against that same dimension within 0.5% and full rotation against the reference within 0.5°. The imposed speed, inherited velocity, occurrence timing, continuing bearings and single release event need separate checks. Motions has no complete same-revision result or independent review for the changed consumers.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionPropActs.ts#AutoMovieMotionPropActs.pushPull

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`pushPull` passes the handles in order to `Passage.ride`. `src/internal/statement/supported.ts` faces the second site of each handle and gives every relation the same contact and end. The public `contact` and `release` alias those two events. A press gives the ride the authored duration with no carrier. The stance holds through recovery. For travel the stance’s staying supports end at contact, where `Passage.steps` begins. The load path and handles last to `walks/end`. Friction, load and contact freedoms remain inputs to the compiler.

The ordered `returns` map calls `AutoMovieMotionReach.bring` directly at `works/end` once per return. It passes the end, target, freedoms, approach, rank and arrival unchanged. `src/internal/statement/standing.ts` supplies the posture with the bearings and balance left to the enclosing act. With no returns it emits nothing. `pushPull` no longer constructs a second end from the latest return. The single `end` follows `release` by `recovers`. A return may reference that end or have its own arrival. `act` puts ride, steps and returns inside the same cut while keeping the public clock and declared bearings outside it.

`Passage.ride` uses `supported` and `leading` for the encounter. A zero approach starts the stance base at contact. A symbolic approach leaves coincidence to the reader. For travel the load and handles end at the nested cycle’s end, even with an initial loading interval or a late member. A press adds no steps or load path. The unchanged companion in the cut case checks selection, but a separate return with the same distribution as `recovers` still needs an independent draw comparison.

`AutoMovieMotionPropActs.test.ts` plays pressing and travelling loads, one and two `handles` and `returns` set and empty. `AutoMovieMotionPropActs.manner.test.ts` checks press contact and return through `checkVaried`.

`AutoMovieMotionPropActs.test.ts` calls `assertActJoins` for the arm and tip at `contact`, `release` and `end` while the load stays in place.

Earlier CI passed all 11 cases in the two cited Motions test files. Those results predate the current test changes.

For the moving load, the case measures the velocities of load and pusher along the played path right after the departure and right before the release. Both have the stated speed, and they agree within 0.003 m/s. It previously passed. Motions still needs a check behind the release and a passing full run.

The returning helper case in `AutoMovieMotionPropActs.test.ts` now reads both sides of the cart stop. Before release, the cart glides under the push. After release it must be parked with the walker standing, zero outgoing cart speed and no drift during the helper’s return.

`AutoMovieMotionPropActs.manner.test.ts` supplied the same occurrence draw to recovery and return. Two draws could send the hand home after the end being measured. The return now references the public `end` and the test checks that arrival along with the joins at contact, release and recovery. These changes await execution and review.

The two pushes in `carryingCases.ts` lead a separate table slide. The shopping case in `pushedCases.ts` moves a different load. The staged joins still need a verdict with the revised return reference.

In `AutoMovieMotionPropActs.manner.test.ts`, the interruption during approach must keep the incoming tip velocity and prevent contact from starting later. The other tip must still make contact and return.

Compare handle and tip separation in load axes within 0.5% of the reference handle span and full relative rotation within 0.5° of reference. Check load size within 0.5% of its original dimension. The cart’s stop, release and return rates, contact force requests and the absence of contact after an early cut are separate outcomes. Motions still needs independent review and passing press, travel and staged cases on the same revision.

- satisfied: false
