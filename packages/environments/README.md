# `@automovie/environments`

Declare places, such as rooms, openings, ground and routes. A place takes every thing that stands in it from its caller, and the [compiler](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md) builds the walls, floors, frames and ways from the declaration.

The package root exports [primitives](src/primitives/index.ts), each of which declares one spatial outcome. Use the environment functions of [`@automovie/archetypes`](https://github.com/samchon/automovie/blob/master/packages/archetypes/README.md) for every other part of a place until they move here.

## Open a wall between two rooms

```ts
import { AutoMovieEnvironmentOpening } from "@automovie/environments";
import type { IAutoMovieEnvironmentLevel } from "@automovie/interface";

export const ground: IAutoMovieEnvironmentLevel = {
  id: "ground",
  height: 2.8,
  rooms: [
    { id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } },
    { id: "study", outline: { type: "rectangle", x: 4, z: 0, width: 4, depth: 4 } },
  ],
  openings: [
    AutoMovieEnvironmentOpening.betweenRooms({
      id: "way",
      kind: "passage",
      from: "hall",
      to: "study",
      width: 1.2,
      height: 2.1,
    }),
  ],
};
```

Lengths are in meters. The compiler finds the wall that the two rooms share, cuts the opening in its middle and joins the two floors through it.
