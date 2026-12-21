# src/primitives/human/authoring/group/AutoMovieMotionHumanAgenda.ts#AutoMovieMotionHumanAgenda.command

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the `agenda` group operation binding the authored `source`, `agenda`, and `routes` for the Motion compiler's agenda evaluator.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the caller's `source`, `agenda`, and `routes` directly in the literal agenda command declaration without planning visits, timetables, or routes locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two passing public SDK tests in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanAgenda.test.ts` exercise `AutoMovieMotionHumanAgenda.command`:

- `"command declares the agenda operation with source, agenda and routes binding"` verifies the declared operation fields and binding.
- `"command admits in a motion program and refuses execution until the agenda evaluator law is bound"` admits the declaration through `AutoMovieCompiler.motion.program` and verifies `motion.prepare` refuses execution with a `service` finding until the agenda evaluator law is bound.
