# src/primitives/human/authoring/group/AutoMovieMotionHumanAgenda.ts#AutoMovieMotionHumanAgenda.command

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an agenda command for background actors by returning an IAutoMovieMotionAgendaCommand carrying the authored source location, agenda definition and agendaRoutes binding name for the Motion compiler to plan.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only builds the literal agenda record with type agenda from its three props and invokes no helper; station capacity, object ownership, route walks, refusal checks and discrete-event scheduling are all performed by the compiler's agenda planner.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanAgenda.command declares: It declares an agenda command for background actors by returning an IAutoMovieMotionAgendaCommand carrying the authored source location, agenda definition and agendaRoutes binding name for the Motion compiler to plan. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
