# Write a template

Compose public [primitives](primitives.md) and templates around one spatial relation that a production can express with the same APIs. Allow any depth of nesting without import cycles.

1. Identify the actions, supports, openings and destinations. Specify the states in which each passage must remain usable, including simultaneous actions and carried loads. Never infer passage from width alone.
2. Name the template for its relation, such as seats around a focus. Vary that relation by arguments. Give unrelated layouts separate templates.
3. Publish the names that actions and other places use. Specify the openings, supports and clear spaces the template guarantees.
4. Define [slots](slots.md) for the objects the caller supplies.
5. Follow the [template file layout and call boundaries](files.md).
