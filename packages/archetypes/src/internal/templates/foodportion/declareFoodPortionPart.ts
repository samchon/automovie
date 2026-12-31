import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeFoodPortion } from "../../../templates/props/AutoMovieArchetypeFoodPortion";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** A slab of food on its underside with top, pick and rest contact sites. */
export function declareFoodPortionPart(
  params: AutoMovieArchetypeFoodPortion.IPartParams,
  sizes: typeof AutoMovieArchetypeFoodPortion.SIZES,
  colors: typeof AutoMovieArchetypeFoodPortion.COLORS,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeFoodPortion.Kind = params.kind ?? "steak";
  const size = sizes[kind];
  const width: Measure = params.width ?? size.width;
  const height: Measure = params.height ?? size.height;
  const depth: Measure = params.depth ?? size.depth;
  const authoredSize = params.width !== undefined || params.height !== undefined || params.depth !== undefined;
  const kg: Measure = params.kg ?? (authoredSize
    ? AutoMovieArchetypeMeasure.product([1000, width, height, depth])
    : size.mass);
  const color = params.color ?? colors[kind];
  const top = AutoMovieArchetypeMeasure.product([0.5, height]);
  const bottom = AutoMovieArchetypeMeasure.product([-0.5, height]);
  const body: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: AutoMovieArchetypeMatter.measured({ material: "food", color, kg }),
      width,
      height,
      depth,
    }),
    ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
    sites: {
      top: {
        frame: { type: "facing", xyz: [0, top, 0], out: [0, 1, 0], along: [1, 0, 0] },
        surface: { type: "rectangle", width, depth },
        material: "food",
      },
      pick: {
        frame: { type: "facing", xyz: [0, top, 0], out: [0, 1, 0], along: [1, 0, 0] },
        surface: { type: "point" },
        material: "food",
      },
      rest: {
        frame: { type: "facing", xyz: [0, bottom, 0], out: [0, -1, 0], along: [1, 0, 0] },
        surface: { type: "rectangle", width, depth },
        material: "food",
      },
    },
  };
  const rig = AutoMovieArchetypePart.frame({
    floor: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      body: AutoMovieArchetypePart.use(body),
    },
    joins: {
      rest: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "floor"),
        AutoMovieArchetypePart.ref("body", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: {
      top: AutoMovieArchetypePart.ref("body", "top"),
      pick: AutoMovieArchetypePart.ref("body", "pick"),
      rest: AutoMovieArchetypePart.ref("body", "rest"),
    },
  });
}
