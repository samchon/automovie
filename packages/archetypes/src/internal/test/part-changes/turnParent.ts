import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartFrame,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../models/core/AutoMovieArchetypePart";
import { forwarded } from "../../part-templates/mechanism/forwarded";

/** The thing on a parent that holds its `base` in another frame, under the same public names. */
export function turnParent(
  part: IAutoMoviePartAssembly,
  frame: IAutoMoviePartFrame,
): IAutoMoviePartAssembly {
  const { ports, ...published } = forwarded("thing", part);
  const { base: _base, ...others } = ports;
  return AutoMovieArchetypePart.assemble({
    base: "parent",
    uses: {
      parent: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
        mount: { frame, accepts: "support" },
      })),
      thing: AutoMovieArchetypePart.use(part),
    },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("parent", "mount"), AutoMovieArchetypePart.ref("thing", "base")) },
    ...published,
    ports: { ...others, base: AutoMovieArchetypePart.ref("parent", "base") },
  });
}
