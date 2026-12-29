# Write a template

A template composes public [primitives](primitives.md) and other templates into a place by one spatial relation, such as seats around one focus or rooms along one line of travel. An author must be able to write the same place in a production. Templates may contain each other to any depth without an import cycle.

1. Start with the actions. Name their supports, openings and destinations, and the state in which each passage must remain usable. Frame width alone cannot tell whether one person can carry a tray through a doorway while another opens the door.
2. Name the relation, never a room type, era, culture, product or film. A tea room and a courtroom differ in arguments alone.
3. Never select between unrelated layouts by an option such as `kind`. Write a template for each relation instead.
4. Publish the names that actions and other places use, and state which openings, supports and clear spaces the place promises.

## Take things from the caller

- A slot is a position of the place that a supplied thing fills. Require a filling for every slot that the place cannot do without, and supply no default object. Leave an optional slot empty when the caller gives nothing, and the compiler leaves out what refers to it.
- Accept an inline part, a use and a reference to a registered part alike.
- State what the slot demands: its mount, each port, site and control that the place uses, with the kind and the surface or unit, and a size bound in meters along the axes of the slot where the place has one. Never name a product family. The caller maps the names of the thing to these names. Never guess a name from a similar one.
- Never ask the caller to repeat a size, count or stop that the supplied thing already states. When the contract offers no way to read it, require the value without a default and report the [missing capability](principle.md#when-a-capability-is-missing).
- Fill one opening once. Name the port that stands in it and the controls that open it.
- Leave a thing that misses a demand as it is. Without the mount it stands at its own origin, and beyond the bound it keeps its size. The compiler reports either at the slot. Report a misfit that no finding names as a missing capability.

## Place the files

In this package, put each public template and its parameter types under `src/templates/`, named after its relation. In a production, keep templates in the production's source.

- Write the body in `src/internal/templates/`, one function for each file. The public function only delegates to it. Put other private helpers and data under `src/internal/`.
- Let the body use `@automovie/interface`, public primitives and other public templates. It reaches no body of another function, directly or through a helper, a barrel or another name.
- When a declaration needs more of another body, make the shared part a public primitive first.
