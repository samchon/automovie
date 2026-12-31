import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { MEASURE } from "../authored-measures/MEASURE";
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
  const share = MEASURE.over({ dimension: "{pair.previous}" }, MEASURE.most(1, MEASURE.less({ dimension: "{pair.count}" }, 1)));
  const z = MEASURE.times(input.front, MEASURE.less(1, MEASURE.times(2, share)));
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
          [right + "Root"]: partPort([MEASURE.times(-1, input.side), input.height, z], "support"),
        },
      },
      uses: { [left]: AutoMovieArchetypePart.use(input.left), [right]: AutoMovieArchetypePart.use(input.right) },
      joins: {
        [left + "Mount"]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(input.body, left + "Root"), AutoMovieArchetypePart.ref(left, "base")),
        [right + "Mount"]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(input.body, right + "Root"), AutoMovieArchetypePart.ref(right, "base")),
      },
      controls: {
        [left + "Joint1"]: AutoMovieArchetypePart.ref(left, left + "Joint1"),
        [left + "Joint2"]: AutoMovieArchetypePart.ref(left, left + "Joint2"),
        [right + "Joint1"]: AutoMovieArchetypePart.ref(right, right + "Joint1"),
        [right + "Joint2"]: AutoMovieArchetypePart.ref(right, right + "Joint2"),
      },
      ports: { [left]: AutoMovieArchetypePart.ref(left, "tip"), [right]: AutoMovieArchetypePart.ref(right, "tip") },
      sites: { [left]: AutoMovieArchetypePart.ref(left, "foot"), [right]: AutoMovieArchetypePart.ref(right, "foot") },
      symmetries: { mirror: { parts: mirror.parts } },
    },
  };
}
