# Primitives and templates

A primitive declares one part, shape, connection or contact that unrelated things share. A template composes primitives and other templates into a thing by one relation, such as leaves that cover an outline. A preset is a set of values for one subject. A [family](family.md) is a template with the dimensions and variants it accepts.

## Write a primitive

- State one reusable result without naming a subject. Reuse an existing primitive when only its values differ.
- Publish a primitive when two unrelated families use it and its inputs can be explained without naming either. Expose it independently of those families.

## Write a template

- Compose only public primitives and templates, so that an author can write the same thing in a production. Templates may contain each other to any depth without an import cycle.
- Name a template by its relation and give each subject a preset. A cello and a lute are two presets of one hollow body with strings.
- Never select between unrelated bodies by an option such as `kind`. Write a template for each relation instead.
- Give every input and published control an effect that a reader of the result can observe, such as a size, a limit, an outcome or a joint that moves. Split the inputs of two forms when one form ignores a size of the other.

## Write a preset

- Give only values that its template accepts, with their sources. A subject that needs another part, limit or relation needs another template.
- Let an author replace each value without copying the preset.

## Accept a supplied part

- Accept an inline part, a use and a reference to a registered part for every part that the caller may supply.
- State what the slot demands: its mount, each port, site and control that it uses, with the kind and unit, and a size bound in meters where the thing has one. The caller maps the names of the filling to these names. Never guess a name from a similar one.
- Require a filling for a slot that the thing cannot do without. Leave an optional slot empty when the caller gives nothing, and the compiler leaves out what refers to it.
- Leave a filling that misses a demand as it is. Without the mount it stands at its own origin, and beyond the bound it keeps its size. The compiler reports either at the slot.
- Take its size, count, mass and rolling radius from the part itself. Never assume a default for a measure of a supplied part or repeat a measure that the part already states. When the parent cannot read a measure it needs, require it from the caller and report the [missing capability](principle.md#missing-capabilities).
- When a supplied part replaces one of the family's own, drop the dimensions, mass and sites of the replaced part together.
