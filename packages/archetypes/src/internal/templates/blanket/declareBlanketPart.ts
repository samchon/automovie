import { BLANKET_REFERENCE } from "./BLANKET_REFERENCE";
import { BLANKET_BUILD } from "./BLANKET_BUILD";
import { BLANKET_COLORS } from "./BLANKET_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeBlanket } from "../../../templates/props/AutoMovieArchetypeBlanket";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;
type SurfaceShape = Surface["surface"];

function site(
  xyz: readonly [Measure, Measure, Measure],
  out: readonly [number, number, number],
  surface: SurfaceShape,
  extra: Pick<Surface, "material" | "width" | "depth">,
): Surface {
  return {
    frame: { type: "facing", xyz, out, along: [1, 0, 0] },
    surface,
    ...extra,
  };
}

/** A loose blanket panel from one public fabric block, contact sites and optional fold site. */
export function declareBlanketPart(
  params: AutoMovieArchetypeBlanket.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeBlanket.REFERENCE = BLANKET_REFERENCE;
  const stock: AutoMovieArchetypeBlanket.IBuild = BLANKET_BUILD;
  const colors: typeof AutoMovieArchetypeBlanket.COLORS = BLANKET_COLORS;
  const kind = params.kind ?? "throw";
  const own = reference[kind];
  const width: Measure = params.width ?? own.width;
  const length: Measure = params.length ?? own.length;
  const thickness: Measure = params.thickness ?? own.thickness;
  const arealMass: Measure = params.arealMass ?? own.arealMass;
  const fold = params.fold;
  const { edge, flat, foldBand } = { ...stock, ...params.build };
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfLength = AutoMovieArchetypeMeasure.product([0.5, length]);
  const halfThickness = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const twinned = AutoMovieArchetypeMeasure.product([2, flat, thickness]);
  const plainWidth = AutoMovieArchetypeMeasure.difference(width, twinned);
  const plainLength = AutoMovieArchetypeMeasure.difference(length, twinned);
  const held = AutoMovieArchetypeMeasure.product([edge, thickness]);
  const heldRadius = AutoMovieArchetypeMeasure.product([0.5, held]);
  const pinch = (x: 1 | 0 | -1, z: 1 | -1): Surface =>
    site(
      [
        x === 0 ? 0 : x === 1 ? halfWidth : AutoMovieArchetypeMeasure.product([-1, halfWidth]),
        0,
        z === 1 ? halfLength : AutoMovieArchetypeMeasure.product([-1, halfLength]),
      ],
      [0, 1, 0],
      { type: "span", length: 0.02, radius: heldRadius },
      { material: "fabric" },
    );
  const color = params.color ?? colors[kind];
  const body: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: AutoMovieArchetypeMatter.measured({
        material: "fabric",
        color,
        kg: AutoMovieArchetypeMeasure.product([arealMass, width, length]),
      }),
      width,
      height: thickness,
      depth: length,
    }),
    ...(params.sheet === undefined
      ? {}
      : {
          yields: {
            type: "sheet" as const,
            fabric: params.sheet.fabric,
            along: "z" as const,
            source: params.sheet.source,
          },
        }),
    sites: {
      leftTopEdge: pinch(1, -1),
      topEdge: pinch(0, -1),
      rightTopEdge: pinch(-1, -1),
      bottomEdge: pinch(0, 1),
      bottomLeftCorner: pinch(1, 1),
      bottomRightCorner: pinch(-1, 1),
      centerDrape: site([0, halfThickness, 0], [0, 1, 0], { type: "rectangle", width: plainWidth, depth: plainLength }, { material: "fabric", width: plainWidth, depth: plainLength }),
      ...(fold === undefined
        ? {}
        : {
            foldCenter: site(
              [0, halfThickness, AutoMovieArchetypeMeasure.difference(fold, halfLength)],
              [0, 1, 0],
              { type: "rectangle", width: plainWidth, depth: AutoMovieArchetypeMeasure.product([foldBand, length]) },
              { material: "fabric", width: plainWidth, depth: AutoMovieArchetypeMeasure.product([foldBand, length]) },
            ),
          }),
    },
  };
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: { rig: AutoMovieArchetypePart.use(rig), body: AutoMovieArchetypePart.use(body) },
    joins: {
      rest: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("body", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: {
      leftTopEdge: AutoMovieArchetypePart.ref("body", "leftTopEdge"),
      topEdge: AutoMovieArchetypePart.ref("body", "topEdge"),
      rightTopEdge: AutoMovieArchetypePart.ref("body", "rightTopEdge"),
      bottomEdge: AutoMovieArchetypePart.ref("body", "bottomEdge"),
      bottomLeftCorner: AutoMovieArchetypePart.ref("body", "bottomLeftCorner"),
      bottomRightCorner: AutoMovieArchetypePart.ref("body", "bottomRightCorner"),
      centerDrape: AutoMovieArchetypePart.ref("body", "centerDrape"),
      ...(fold === undefined ? {} : { foldCenter: AutoMovieArchetypePart.ref("body", "foldCenter") }),
    },
  });
}
