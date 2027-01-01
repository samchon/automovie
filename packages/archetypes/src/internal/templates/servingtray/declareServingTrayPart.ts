import { SERVING_TRAY_MODELS } from "./SERVING_TRAY_MODELS";
import { SERVING_TRAY_REFERENCE } from "./SERVING_TRAY_REFERENCE";
import { SERVING_TRAY_COLOR } from "./SERVING_TRAY_COLOR";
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
import type { AutoMovieArchetypeServingTray } from "../../../templates/props/AutoMovieArchetypeServingTray";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

const MATERIALS = { smorling: "wood", grilltider: "steel", smula: "plastic" } as const;
const DENSITIES = { wood: 800, steel: 7850, plastic: 1000 } as const;

function bodySite(
  xyz: readonly [Measure, Measure, Measure],
  out: readonly [number, number, number],
  along: readonly [number, number, number],
  surface: Surface["surface"],
  material: string,
): Surface {
  return {
    frame: { type: "facing", xyz, out, along },
    surface,
    material,
  };
}

/** A low serving tray composed from one block, shell mass expression and six contact sites. */
export function declareServingTrayPart(
  params: AutoMovieArchetypeServingTray.IPartParams = {},
): IAutoMoviePartAssembly {
  const models: typeof AutoMovieArchetypeServingTray.MODELS = SERVING_TRAY_MODELS;
  const reference: typeof AutoMovieArchetypeServingTray.REFERENCE = SERVING_TRAY_REFERENCE;
  const defaultColor: string = SERVING_TRAY_COLOR;
  const model = params.model ?? "smorling";
  const isSpecimen = model === "specimen";
  const figures: AutoMovieArchetypeServingTray.Figures = isSpecimen ? {} : models[model];
  const width: Measure = params.width ?? figures.width ?? 0.36;
  const depth: Measure = params.depth ?? figures.depth ?? 0.2;
  const height: Measure = params.height ?? figures.height ?? 0.03;
  const wall: Measure = params.wall ?? reference.wall;
  const authored = isSpecimen || params.width !== undefined || params.depth !== undefined ||
    params.height !== undefined || params.wall !== undefined;
  const defaultMaterial = isSpecimen ? "wood" : MATERIALS[model];
  const matter = params.matter ?? defaultMaterial;
  const material: string = typeof matter === "string" ? matter : matter.id;
  const density = DENSITIES[
    typeof matter === "string" && matter in DENSITIES
      ? (matter as keyof typeof DENSITIES)
      : defaultMaterial
  ];
  const outer = AutoMovieArchetypeMeasure.product([width, height, depth]);
  const inner = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, wall])),
    AutoMovieArchetypeMeasure.difference(height, wall),
    AutoMovieArchetypeMeasure.difference(depth, AutoMovieArchetypeMeasure.product([2, wall])),
  ]);
  const shell = AutoMovieArchetypeMeasure.difference(outer, inner);
  const kg: Measure = params.kg ?? (authored
    ? AutoMovieArchetypeMeasure.product([density, shell])
    : reference.mass);
  const color = params.color ?? defaultColor;
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfHeight = AutoMovieArchetypeMeasure.product([0.5, height]);
  const floorY = AutoMovieArchetypeMeasure.difference(wall, halfHeight);
  const topY = halfHeight;
  const bottomY = AutoMovieArchetypeMeasure.product([-1, halfHeight]);
  const innerWidth = AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, wall]));
  const innerDepth = AutoMovieArchetypeMeasure.difference(depth, AutoMovieArchetypeMeasure.product([2, wall]));
  const body: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: AutoMovieArchetypeMatter.measured({
        material,
        ...(typeof matter === "string" ? {} : { substance: matter }),
        color,
        kg,
      }),
      width,
      height,
      depth,
    }),
    sites: {
      inside: bodySite([0, floorY, 0], [0, 1, 0], [1, 0, 0], { type: "rectangle", width: innerWidth, depth: innerDepth }, material),
      mouth: bodySite([0, topY, 0], [0, 1, 0], [1, 0, 0], { type: "rectangle", width, depth }, material),
      rest: bodySite([0, floorY, 0], [0, 1, 0], [1, 0, 0], { type: "point" }, material),
      push: bodySite([0, bottomY, 0], [0, -1, 0], [1, 0, 0], { type: "rectangle", width, depth }, material),
      leftGrip: bodySite([halfWidth, 0, 0], [1, 0, 0], [0, 0, 1], { type: "rectangle", width: AutoMovieArchetypeMeasure.product([0.6, depth]), depth: height }, material),
      rightGrip: bodySite([AutoMovieArchetypeMeasure.product([-1, halfWidth]), 0, 0], [-1, 0, 0], [0, 0, 1], { type: "rectangle", width: AutoMovieArchetypeMeasure.product([0.6, depth]), depth: height }, material),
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
      inside: AutoMovieArchetypePart.ref("body", "inside"),
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      rest: AutoMovieArchetypePart.ref("body", "rest"),
      push: AutoMovieArchetypePart.ref("body", "push"),
      leftGrip: AutoMovieArchetypePart.ref("body", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("body", "rightGrip"),
    },
  });
}
