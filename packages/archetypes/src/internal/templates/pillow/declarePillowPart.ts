import { PILLOW_REFERENCE } from "./PILLOW_REFERENCE";
import { PILLOW_BUILD } from "./PILLOW_BUILD";
import { PILLOW_COLORS } from "./PILLOW_COLORS";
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
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypePillow } from "../../../templates/props/AutoMovieArchetypePillow";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

/** A stuffed pillow as one fabric block with broad faces and corner pinches. */
export function declarePillowPart(
  params: AutoMovieArchetypePillow.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypePillow.REFERENCE = PILLOW_REFERENCE;
  const stock: AutoMovieArchetypePillow.IBuild = PILLOW_BUILD;
  const colors: typeof AutoMovieArchetypePillow.COLORS = PILLOW_COLORS;
  const kind = params.kind ?? "bed";
  const own = reference[kind];
  const width: Measure = params.width ?? own.width;
  const length: Measure = params.length ?? own.length;
  const thickness: Measure = params.thickness ?? own.thickness;
  const seam: Measure = params.seam ?? own.seam;
  const authored = params.width !== undefined || params.length !== undefined ||
    params.thickness !== undefined || params.seam !== undefined;
  const color = params.color ?? colors[kind];
  const volume = AutoMovieArchetypeMeasure.product([width, length, thickness]);
  const density = kind === "bed" ? 43.6 : 32.6;
  const kg: Measure = params.kg ?? (authored
    ? AutoMovieArchetypeMeasure.product([density, volume])
    : own.mass);
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfLength = AutoMovieArchetypeMeasure.product([0.5, length]);
  const halfThickness = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const { corner, swelling } = { ...stock, ...params.build };
  const cornerX = AutoMovieArchetypeMeasure.product([corner, width]);
  const cornerZ = AutoMovieArchetypeMeasure.product([corner, length]);
  const swellingSections: AutoMovieArchetypeSketch.ISection[] = [
    ...swelling.rows.map(({ at, rise }) => {
      const y: Measure = AutoMovieArchetypeMeasure.product([-0.5, rise, thickness]);
      const scale: Measure = AutoMovieArchetypeMeasure.sum([
        swelling.side,
        AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(1, swelling.side), at]),
      ]);
      const hx: Measure = AutoMovieArchetypeMeasure.product([scale, halfWidth]);
      const hz: Measure = AutoMovieArchetypeMeasure.product([scale, halfLength]);
      return AutoMovieArchetypeSketch.section<string>(y, [
        { point: [AutoMovieArchetypeMeasure.product([-1, hx]), AutoMovieArchetypeMeasure.product([-1, hz])], corner: true },
        { point: [hx, AutoMovieArchetypeMeasure.product([-1, hz])], corner: true },
        { point: [hx, hz], corner: true },
        { point: [AutoMovieArchetypeMeasure.product([-1, hx]), hz], corner: true },
      ]);
    }),
    ...[...swelling.rows].reverse().map(({ at, rise }) => {
      const y: Measure = AutoMovieArchetypeMeasure.product([0.5, rise, thickness]);
      const scale: Measure = AutoMovieArchetypeMeasure.sum([
        swelling.side,
        AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(1, swelling.side), at]),
      ]);
      const hx: Measure = AutoMovieArchetypeMeasure.product([scale, halfWidth]);
      const hz: Measure = AutoMovieArchetypeMeasure.product([scale, halfLength]);
      return AutoMovieArchetypeSketch.section<string>(y, [
        { point: [AutoMovieArchetypeMeasure.product([-1, hx]), AutoMovieArchetypeMeasure.product([-1, hz])], corner: true },
        { point: [hx, AutoMovieArchetypeMeasure.product([-1, hz])], corner: true },
        { point: [hx, hz], corner: true },
        { point: [AutoMovieArchetypeMeasure.product([-1, hx]), hz], corner: true },
      ]);
    }),
  ];
  const face = (up: boolean): Surface => ({
    frame: { type: "facing", xyz: [0, up ? halfThickness : AutoMovieArchetypeMeasure.product([-1, halfThickness]), 0], out: [0, up ? 1 : -1, 0], along: [1, 0, 0] },
    surface: { type: "rectangle", width: halfWidth, depth: halfLength },
    material: "fabric",
  });
  const pinch = (side: 1 | -1): Surface => ({
    frame: {
      type: "turns",
      xyz: [side === 1 ? cornerX : AutoMovieArchetypeMeasure.product([-1, cornerX]), 0, cornerZ],
      turns: [{ axis: "y", degrees: side * 45 }, { axis: "x", degrees: 90 }],
    },
    surface: { type: "span", length: seam, radius: AutoMovieArchetypeMeasure.product([0.5, seam]) },
    material: "fabric",
  });
  const body: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: AutoMovieArchetypeMatter.measured({ material: "fabric", color, kg }),
      width,
      height: thickness,
      depth: length,
      ...(swellingSections.length >= 2 ? { drawing: AutoMovieArchetypeSketch.loft<string>(swellingSections) } : {}),
    }),
    ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
    sites: {
      restFace: face(true),
      centerHug: face(false),
      leftCornerGrip: pinch(1),
      rightCornerGrip: pinch(-1),
    },
  };
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: { rig: AutoMovieArchetypePart.use(rig), body: AutoMovieArchetypePart.use(body) },
    joins: { rest: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("body", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: {
      restFace: AutoMovieArchetypePart.ref("body", "restFace"),
      centerHug: AutoMovieArchetypePart.ref("body", "centerHug"),
      leftCornerGrip: AutoMovieArchetypePart.ref("body", "leftCornerGrip"),
      rightCornerGrip: AutoMovieArchetypePart.ref("body", "rightCornerGrip"),
    },
  });
}
