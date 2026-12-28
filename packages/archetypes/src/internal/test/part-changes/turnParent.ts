import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartFrame,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import { forwarded } from "../../part-templates/mechanism/forwarded";

/** The thing on a parent that holds its `base` in another frame, under the same public names. */
export function turnParent(
  part: IAutoMoviePartAssembly,
  frame: IAutoMoviePartFrame,
): IAutoMoviePartAssembly {
  const { ports, ...published } = forwarded("thing", part);
  const { base: _base, ...others } = ports;
  return A.assemble({
    base: "parent",
    uses: {
      parent: A.use(A.frame({
        base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
        mount: { frame, accepts: "support" },
      })),
      thing: A.use(part),
    },
    joins: { mount: A.fixed(A.ref("parent", "mount"), A.ref("thing", "base")) },
    ...published,
    ports: { ...others, base: A.ref("parent", "base") },
  });
}
