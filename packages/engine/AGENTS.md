# Engine package

`@automovie/engine` owns deterministic computation: validation and admission, staging and film assembly, kinematics and range of motion, universal motion primitives and machinery kernels for any entity, geometry and tessellation, physical simulation and playback, seeded randomness and math. See the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Boundaries

| Not here | Owner |
| --- | --- |
| Pure contracts the engine reads or returns | `interface` |
| Action laws of any entity and their vocabulary | `motions` |
| The human figure and its construction inputs | `human` |
| Seeded objects, their affordances and data tables | `archetypes` |
| Scene building, drawing and anything that imports `three` | `render` |
| Files, processes and browsers | `cli`, through `render` hosts |

A motion primitive or kernel belongs here only when it is universal and cites its practice, such as sampling, planting, retargeting, secondary motion, Ackermann steering or a catenary. It takes an entity's links, effectors and parameters, never a species, vehicle or person by name. A function whose name or parameters name an act, such as sit, grip, trot or drive, belongs in `motions`.

## Kernels in flight

Campaign #4329 is adding entity-agnostic kernels under `src/motion/` for the non-human laws that are leaving `archetypes`. `src/motion/index.ts` routes them as they land, among them `AutoMovieEngineMotionCourse`, `Profile`, `Cycle`, `Stride`, `GroundFit`, `Vehicle` and `Stack`. No non-human law calls them yet; the human authoring owners in `motions` already read `Frame` and `Stack`. Before porting a course, clock, pendulum or vehicle closed form out of `archetypes`, read these owners and extend one rather than adding a second.

## Adding an operation

1. Search `src/` for an owner first, because each algorithm has one owner.
2. Declare the contract types in `packages/interface/src/<topic>/`.
3. Add or extend the owner in `src/<topic>/AutoMovieEngine<Name>.ts`.
4. Keep private code in `src/<topic>/internal/`; export through `index.ts`.
5. Write its Evidence document under `predicate/<topic>/`.
6. Test it in `test/src/features/engine/<topic>/test_engine_<topic>_<name>.ts`.

[Conventions](../../.agents/skills/development/convention.md) set names, layout and JSDoc, and [contracts](../../.agents/skills/contracts/SKILL.md) set the Evidence answers.

## Invariants

- The only runtime dependency is `@automovie/interface`.
- No `three`, `node:` or React import appears under `src/`.
- Randomness comes only from `AutoMovieEngineRandom`'s seeded streams.
- Never call `Math.random`, and never let wall-clock time change a result.

Wall-clock reads exist only behind opt-in work diagnostics, such as `observeWork` in the contour refinement, and they never feed a result.

Port an algorithm whole from its paper or from permissively licensed source and name the source next to the code, as [algorithms](../../.agents/skills/development/convention.md#algorithms) require, with each Apache-2.0 port listed in `THIRD_PARTY_NOTICES.md`.

## Checks

Engine tests live in `test/src/features/engine/<topic>/` and are named `test_engine_<topic>_<case>`. Select a topic by substring, for example `pnpm test:esbuild --include test_engine_kinematics`, after reading the type-check watch under [validation](../../.agents/skills/development/validation.md). Write cases under [testing](../../.agents/skills/development/testing.md), with expected values computed from closed forms.
