# Write a template

A template composes public [primitives](primitives.md) and other templates into a place by one spatial relation, such as seats around one focus or rooms along one line of travel. An author must be able to write the same place in a production. Templates may contain each other to any depth without an import cycle.

1. Start with the actions. Name their supports, openings and destinations, and the state in which each passage must remain usable. Frame width alone cannot tell whether one person can carry a tray through a doorway while another opens the door.
2. Name the relation, never a room type, era, culture, product or film. A tea room and a courtroom differ in arguments alone.
3. Never select between unrelated layouts by an option such as `kind`. Write a template for each relation instead.
4. Publish the names that actions and other places use, and state which openings, supports and clear spaces the place promises.

## Take things from the caller

- Require every thing that the place cannot do without, and supply no default object. When the caller gives nothing for an optional position, leave out everything that refers to it.
- Accept an inline part, a use and a reference to a registered part alike.
- State what the place needs from a thing by its port, sites and controls, never by a product family. The caller maps those names to the names of the thing. Never guess a name from a similar one.
- Never ask the caller to repeat a size, count or stop that the supplied thing already states. When the contract offers no way to read it, require the value without a default and report the [missing capability](principle.md#when-a-capability-is-missing).
- Fill one opening once. Name the port that stands in it and the controls that open it.
- Leave a thing that does not fit where the declaration puts it, for the compiler to report beside the result. When the compiler reports nothing, report the missing check as a missing capability.

In this package, group templates by relation under `src/templates/`. In a production, keep them in the production's source.
