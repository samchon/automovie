# src/primitives/human/authoring/group/AutoMovieMotionHumanAgenda.ts#AutoMovieMotionHumanAgenda.command

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an agenda command for background actors by returning an IAutoMovieMotionAgendaCommand carrying the authored source location, agenda definition and agendaRoutes binding name for the Motion compiler to plan.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only builds the literal agenda record with type agenda from its three props and invokes no helper; station capacity, object ownership, route walks, refusal checks and discrete-event scheduling are all performed by the compiler's agenda planner.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanAgenda.command gives background actors ordered jobs at stations with bounded capacity, and the compiler plans them as a discrete-event simulation. The public SDK tests are in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanAgenda.test.ts`. Each compiles the returned command with `AutoMovieMotionCompiler.compile` and binds a routes value: a 6 m by 4 m floor, with `door`, `counter` and `exit` places and walkers of 1 m/s. All seven pass at HEAD:

- "plans each actor's visits and walks once the bound routes are given": two visits give walks of 0 to 2 s and 3 to 5 s, with stays of 2 to 3 s and 5 to 6 s.
- "keeps the same timetable on repeated binds and replans for a new generation".
- "serves a full station's waiting actor as a place is freed, and both at once when the station has room": two actors arrive at 2 s and 2.5 s. With a capacity of 1, the second is served from 3 s to 4 s; with a capacity of 2, from 2.5 s.
- "serves an actor who arrives at a closed station at its next opening, …": an actor arrives at 2 s at a counter closed at 1.5 s. It is served at the 4 s opening, and its next visit moves later. With no later opening, the visit fails with `closed`, and the next job fails with `after`.
- "gives a carried object one owner from the take to the end of the give": the box is owned from 2 s to 6 s.
- "refuses a duplicate station, an unknown station, …": six refusals, on `stations[2].id`, `actors[0].jobs[0].station`, `actors[0].jobs[0].dwell`, `actors[0].start`, `stations[0].open[1]` and `actors[0].jobs[0].repetitions`.
- "publishes an actor without a walker as a refusal at the actor's place in the agenda".

A served actor's stay may end after the station closes, which the station contract's "wholly inside" wording contradicts (#5427). The tests do not measure `queue` and `work` jobs, the release cue track, a patrol's timetable, an `unreachable` walk, the `elsewhere` and `held` causes, the tie order at one second, or the read at any second across a cut.
