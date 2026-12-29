# Design a Geometry operation

## Generality

Cover every shape and hierarchy the input admits. When an operation fails, identify the geometric cause and handle it across shapes.

- Base constructions, thresholds and exceptions on geometric properties. Never name them for a model, body part or animal, or tune a distance to one mesh.
- Name shared materials by substance alone.

## Dependencies

- In shipped source, import only `@automovie/interface` from the workspace. Exclude `node:` modules and `three` from static and dynamic imports.
- Have the caller or `@automovie/compiler` inject host acceleration.
- Expose reusable prepared queries through the [package root](../../../../../.agents/skills/development/convention.md#layout), including spatial, loft, winding and skin queries.
- Keep Geometry stateless across requests. Apply the [storage and scratch buffer rules](../../../../../.agents/skills/optimization/reuse.md#decide).
