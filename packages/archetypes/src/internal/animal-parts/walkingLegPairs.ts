import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { partPort } from "../part-templates/partPort";
import type { PartMeasure } from "./PartMeasure";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/** Opposed walking legs along a shell. One pair occupies the front station. */
export function walkingLegPairs(input: {
  readonly count: number;
  readonly body: string;
  readonly side: PartMeasure;
  readonly height: PartMeasure;
  readonly front: PartMeasure;
  readonly left: IAutoMoviePartAssembly;
  readonly right: IAutoMoviePartAssembly;
}): IAutoMoviePartAssembly.IGroup {
  const share = M.over({ dimension: "{pair.previous}" }, M.most(1, M.less({ dimension: "{pair.count}" }, 1)));
  const z = M.times(input.front, M.less(1, M.times(2, share)));
  const left = "leftLeg{pair}";
  const right = "rightLeg{pair}";
  const mirror = declareMirrorSymmetry([
    [left + "Joint1", right + "Joint1"],
    [left + "Joint2", right + "Joint2"],
    [left, right],
  ]);
  return {
    count: {
      name: "legPairs", value: input.count, least: 1, most: MOST_COPIES, reason: "Walking legs come in pairs.",
    },
    index: "pair",
    first: 1,
    each: {
      childPorts: {
        [input.body]: {
          [left + "Root"]: partPort([input.side, input.height, z], "support"),
          [right + "Root"]: partPort([M.times(-1, input.side), input.height, z], "support"),
        },
      },
      uses: { [left]: A.use(input.left), [right]: A.use(input.right) },
      joins: {
        [left + "Mount"]: A.fixed(A.ref(input.body, left + "Root"), A.ref(left, "base")),
        [right + "Mount"]: A.fixed(A.ref(input.body, right + "Root"), A.ref(right, "base")),
      },
      controls: {
        [left + "Joint1"]: A.ref(left, left + "Joint1"),
        [left + "Joint2"]: A.ref(left, left + "Joint2"),
        [right + "Joint1"]: A.ref(right, right + "Joint1"),
        [right + "Joint2"]: A.ref(right, right + "Joint2"),
      },
      ports: { [left]: A.ref(left, "tip"), [right]: A.ref(right, "tip") },
      sites: { [left]: A.ref(left, "foot"), [right]: A.ref(right, "foot") },
      symmetries: { mirror: { parts: mirror.parts } },
    },
  };
}
