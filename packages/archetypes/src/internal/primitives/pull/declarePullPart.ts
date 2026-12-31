import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import type { AutoMovieArchetypePull } from "../../../primitives/media/AutoMovieArchetypePull";

type Expression = IAutoMovieModelDeclaration.IExpression<string>;

/** A bar on two posts, with its grip site across the clear span between them. */
export function declarePullPart(input: AutoMovieArchetypePull.IFlatInput): IAutoMoviePartAssembly {
  const postRadius: Expression =
    input.post !== undefined ? input.post : input.radius;
  const half: Expression = AutoMovieArchetypeMeasure.product([0.5, input.length]);
  const gap: Expression = AutoMovieArchetypeMeasure.difference(half, postRadius);
  const gripLength: Expression = AutoMovieArchetypeMeasure.difference(
    input.length,
    AutoMovieArchetypeMeasure.product([4, postRadius]),
  );
  const bar: IAutoMoviePartLeaf = AutoMovieArchetypeBar.straight({
    matter: input.matter,
    length: input.length,
    radius: input.radius,
    ...(input.drawing?.bar !== undefined ? { drawing: input.drawing.bar } : {}),
  });
  const post: IAutoMoviePartLeaf = AutoMovieArchetypeBar.straight({
    matter: input.matter,
    length: input.stand,
    radius: postRadius,
    ...(input.drawing?.post !== undefined ? { drawing: input.drawing.post } : {}),
  });
  const baseFrame: IAutoMoviePartFrameOnly = AutoMovieArchetypePart.frame(
    {
      base: {
        frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
        accepts: "both",
      },
      bar: {
        frame: {
          type: "facing",
          xyz: [AutoMovieArchetypeMeasure.difference(0, half), input.stand, 0],
          out: [1, 0, 0],
          along: [0, 1, 0],
        },
        accepts: "support",
      },
      postLeft: {
        frame: {
          type: "turns",
          xyz: [AutoMovieArchetypeMeasure.difference(0, gap), 0, 0],
          turns: [],
        },
        accepts: "support",
      },
      postRight: {
        frame: {
          type: "turns",
          xyz: [gap, 0, 0],
          turns: [],
        },
        accepts: "support",
      },
    },
    {
      grip: AutoMovieArchetypeContact.of({
        frame: {
          type: "turns",
          xyz: [0, input.stand, 0],
          turns: [],
        },
        shape: { type: "grip", length: gripLength, radius: input.radius },
      }),
    },
  );
  return AutoMovieArchetypePart.assemble({
    base: "base",
    uses: {
      base: AutoMovieArchetypePart.use(baseFrame),
      bar: AutoMovieArchetypePart.use(bar),
      post: AutoMovieArchetypePart.repeat(AutoMovieArchetypePart.use(post), [{ key: "left" }, { key: "right" }]),
    },
    joins: {
      bar: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("base", "bar"), AutoMovieArchetypePart.ref("bar", "base")),
      postLeft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("base", "postLeft"), AutoMovieArchetypePart.ref("post", "base", "left")),
      postRight: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("base", "postRight"), AutoMovieArchetypePart.ref("post", "base", "right")),
    },
    ports: { base: AutoMovieArchetypePart.ref("base", "base") },
    sites: { grip: AutoMovieArchetypePart.ref("base", "grip") },
  });
}
