import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentModule,
} from "@automovie/interface";

import { vclose } from "../../../../test/src/features/internal/vclose";
import { assert, test } from "../../../../test/src/support/unit";
import {
  AutoMovieArchetypeEnvironment as Environment,
} from "./AutoMovieArchetypeEnvironment";

test("resolves tagged and saved environment placements in the same frame", (): void => {
  const use: IAutoMovieEnvironmentModule =
    (): ReturnType<IAutoMovieEnvironmentModule> => ({});
  const actual: IAutoMovieEnvironment = Environment.create({
    id: "tagged",
    items: {
      first: { use, at: { type: "absolute", x: 2, y: 3, z: 4 } },
      second: {
        use,
        at: { type: "anchor", anchor: "first", offset: { x: 1, y: -1, z: 2 } },
      },
    },
  });
  const saved: IAutoMovieEnvironment = Environment.create({
    id: "saved",
    items: {
      first: { use, at: { x: 2, y: 3, z: 4 } },
      second: { use, at: { anchor: "first", offset: { x: 1, y: -1, z: 2 } } },
    },
  });
  assert.equal(
    vclose(actual.anchors.second!.translation, { x: 3, y: 2, z: 6 }, 0) &&
      vclose(saved.anchors.second!.translation, { x: 3, y: 2, z: 6 }, 0),
    true,
    "anchor offset is expressed in the anchored frame",
  );
});
