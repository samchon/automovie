# src/templates/architecture/AutoMovieArchetypeValve.ts#AutoMovieArchetypeValve.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeValve.part` delegates once to `src/internal/templates/valve/declareValvePart.ts#declareValvePart`. The public module and its helper import only `@automovie/interface`, public primitives (`AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeFinish`), public `AutoMovieArchetypeCourse` and `AutoMovieArchetypeValve` itself, without cycles or other builders' internals.

The helper composes the `body` group (split pipe/body tubes, hollow bonnet with ring drawing, stem), the `wheel` group (rim torus, `round` rim site, and a `circle` course of spokes via `AutoMovieArchetypeCourse.part` with zero host trigonometry) and the `gate` group. It wires the `wheel` hinge (`[0, wheelTurn]`), the follower `gate` slide (`[0, bore]`), the `wheel` public control and the `gateGear` screw coupling via `AutoMovieArchetypeCoupling.follow`. All dimensions and positions are symbolic `AutoMovieArchetypeMeasure` expressions. `draw` passes authored numeric inputs and `spokes` count unchanged with `units`, `limits`, the `wheelTurn` law and all seven geometric constraints. The compiler and Geometry resolve the course, expressions, constraints, joints, coupling, solids, site, mass allocation and findings. No local trigonometry, calculation, clamping, repair, random draw or store exists. Static tables live in `src/internal/templates/valve/VALVE_CONSTANTS.ts` (single exported object, imported with `import type` for the public namespace so no runtime import cycle exists).

- satisfied: true
