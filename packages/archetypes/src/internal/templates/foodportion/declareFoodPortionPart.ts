import { FOOD_PORTION_SIZES } from "./FOOD_PORTION_SIZES";
import { FOOD_PORTION_COLORS } from "./FOOD_PORTION_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeFoodPortion } from "../../../templates/props/AutoMovieArchetypeFoodPortion";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Dim = "width" | "height" | "depth" | "mass";

/** A slab of food on its underside with top, pick and rest contact sites. */
export function declareFoodPortionPart(
  params: AutoMovieArchetypeFoodPortion.IPartParams = {},
): IAutoMoviePartAssembly {
  const sizes: typeof AutoMovieArchetypeFoodPortion.SIZES = FOOD_PORTION_SIZES;
  const colors: typeof AutoMovieArchetypeFoodPortion.COLORS = FOOD_PORTION_COLORS;
  const kind: AutoMovieArchetypeFoodPortion.Kind = params.kind ?? "steak";
  const size = sizes[kind];
  const width: Measure = params.width ?? size.width;
  const height: Measure = params.height ?? size.height;
  const depth: Measure = params.depth ?? size.depth;
  const authoredSize = params.width !== undefined || params.height !== undefined || params.depth !== undefined;
  const kg: Measure = params.kg ?? (authoredSize
    ? (typeof width === "number" && typeof height === "number" && typeof depth === "number"
        ? 1000 * width * height * depth
        : AutoMovieArchetypeMeasure.product([1000, width, height, depth]))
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
  const fixed: Partial<Record<Dim, number>> = {};
  if (typeof width === "number") fixed.width = width;
  if (typeof height === "number") fixed.height = height;
  if (typeof depth === "number") fixed.depth = depth;
  if (typeof kg === "number") fixed.mass = kg;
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
    draw: AutoMovieArchetypeDraw.draw({
      family: "foodPortion",
      units: { width: "m", height: "m", depth: "m", mass: "kg" },
      fixed,
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive<"width">("m", "Expected a positive width."),
        height: AutoMovieArchetypeDraw.limitPositive<"height">("m", "Expected a positive height."),
        depth: AutoMovieArchetypeDraw.limitPositive<"depth">("m", "Expected a positive depth."),
        mass: AutoMovieArchetypeDraw.limitPositive<"mass">("kg", "Expected a positive mass."),
      },
    }),
  });
}
