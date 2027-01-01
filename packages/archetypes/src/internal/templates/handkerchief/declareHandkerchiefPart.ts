import { HANDKERCHIEF_REFERENCE } from "./HANDKERCHIEF_REFERENCE";
import { HANDKERCHIEF_COLOR } from "./HANDKERCHIEF_COLOR";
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
import type { AutoMovieArchetypeHandkerchief } from "../../../templates/props/AutoMovieArchetypeHandkerchief";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

function site(
  xyz: readonly [Measure, Measure, Measure],
  out: readonly [number, number, number],
  along: readonly [number, number, number],
  surface: Surface["surface"],
  material: string,
): Surface {
  return { frame: { type: "facing", xyz, out, along }, surface, material };
}

/** A folded eight-layer handkerchief packet or one loose square sheet. */
export function declareHandkerchiefPart(
  params: AutoMovieArchetypeHandkerchief.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeHandkerchief.REFERENCE = HANDKERCHIEF_REFERENCE;
  const defaultColor: string = HANDKERCHIEF_COLOR;
  const side: Measure = params.sideLength ?? reference.sideLength;
  const thickness: Measure = params.thickness ?? reference.thickness;
  const arealMass: Measure = params.arealMass ?? reference.arealMass;
  const color = params.color ?? defaultColor;
  const kg = AutoMovieArchetypeMeasure.product([arealMass, side, side]);
  if (params.sheet !== undefined) {
    const halfSide = AutoMovieArchetypeMeasure.product([0.5, side]);
    const halfThickness = AutoMovieArchetypeMeasure.product([0.5, thickness]);
    const body: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({
        matter: AutoMovieArchetypeMatter.measured({ material: "fabric", color, kg }),
        width: side,
        height: thickness,
        depth: side,
      }),
      yields: { type: "sheet", fabric: params.sheet.fabric, along: "z", source: params.sheet.source },
      sites: {
        centerDab: site([0, halfThickness, 0], [0, 1, 0], [1, 0, 0], { type: "rectangle", width: side, depth: side }, "fabric"),
        middlePinch: site([0, halfThickness, 0], [0, 1, 0], [1, 0, 0], { type: "span", length: side, radius: halfThickness }, "fabric"),
        cornerPinch: site([halfSide, 0, halfSide], [1, 0, 1], [1, 0, -1], { type: "span", length: thickness, radius: thickness }, "fabric"),
      },
    };
    return mount(body, {
      centerDab: AutoMovieArchetypePart.ref("body", "centerDab"),
      middlePinch: AutoMovieArchetypePart.ref("body", "middlePinch"),
      cornerPinch: AutoMovieArchetypePart.ref("body", "cornerPinch"),
    });
  }
  const across = AutoMovieArchetypeMeasure.product([0.25, side]);
  const deep = AutoMovieArchetypeMeasure.product([0.5, side]);
  const stack = AutoMovieArchetypeMeasure.product([8, thickness]);
  const halfAcross = AutoMovieArchetypeMeasure.product([0.5, across]);
  const halfDeep = AutoMovieArchetypeMeasure.product([0.5, deep]);
  const halfStack = AutoMovieArchetypeMeasure.product([0.5, stack]);
  const pinchY = AutoMovieArchetypeMeasure.difference(thickness, halfStack);
  const body: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: AutoMovieArchetypeMatter.measured({ material: "fabric", color, kg }),
      width: across,
      height: stack,
      depth: deep,
    }),
    sites: {
      centerDab: site([0, halfStack, 0], [0, 1, 0], [1, 0, 0], { type: "rectangle", width: across, depth: deep }, "fabric"),
      middlePinch: site([0, pinchY, AutoMovieArchetypeMeasure.product([-1, halfDeep])], [0, 1, 0], [1, 0, 0], { type: "span", length: across, radius: thickness }, "fabric"),
      cornerPinch: site([halfAcross, 0, halfDeep], [1, 0, 1], [1, 0, -1], { type: "span", length: across, radius: halfStack }, "fabric"),
      grip: site([0, 0, halfDeep], [0, 0, 1], [1, 0, 0], { type: "span", length: across, radius: halfStack }, "fabric"),
      pocketFold: site([0, 0, AutoMovieArchetypeMeasure.product([-1, halfDeep])], [0, 0, -1], [1, 0, 0], { type: "rectangle", width: across, depth: stack }, "fabric"),
    },
  };
  const mounted = mount(body, {
    centerDab: AutoMovieArchetypePart.ref("body", "centerDab"),
    middlePinch: AutoMovieArchetypePart.ref("body", "middlePinch"),
    cornerPinch: AutoMovieArchetypePart.ref("body", "cornerPinch"),
    grip: AutoMovieArchetypePart.ref("body", "grip"),
    pocketFold: AutoMovieArchetypePart.ref("body", "pocketFold"),
  });
  return {
    ...mounted,
    rig: {
      channels: [{ id: "opened", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
    },
  };
}

function mount(
  body: IAutoMoviePartLeaf,
  sites: NonNullable<IAutoMoviePartAssembly["sites"]>,
): IAutoMoviePartAssembly {
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: { rig: AutoMovieArchetypePart.use(rig), body: AutoMovieArchetypePart.use(body) },
    joins: { rest: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("body", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites,
  });
}
