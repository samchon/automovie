# `@automovie/environments`

Declare places, such as rooms, openings, ground and routes. A place takes every thing that stands in it from its caller, and the [compiler](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md) builds the walls, floors, frames and ways from the declaration.

The package root exports [primitives](src/primitives/index.ts) for individual spatial outcomes and [templates](src/templates/index.ts) for relations between them. Use `AutoMovieEnvironmentLayout` to build a place and `AutoMovieEnvironmentSpace.compose` to combine reusable spaces.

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
