import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

export interface IPaddleBladeOutline {
  readonly root: number;
  readonly shoulder: { readonly along: number; readonly half: number; readonly rise: number };
  readonly round: { readonly along: number; readonly half: number; readonly rise: number };
  readonly tip: { readonly half: number; readonly rise: number };
}

export const SHARED_PADDLE_BLADE: Readonly<IPaddleBladeOutline> = {
  root: 0.75,
  shoulder: { along: 0.31, half: 0.5, rise: 1 },
  round: { along: 0.84, half: 0.47, rise: 0.82 },
  tip: { half: 0.33, rise: 0.18 },
};

export type CanoePaddleColored = "shaft" | "blade" | "grip";
export type CanoePaddleDimension =
  | "length" | "bladeLength" | "bladeWidth" | "gripSetback" | "mass"
  | "shaftDiameter" | "gripLength" | "topGripLength" | "topGripDiameter"
  | "bladeThickness" | "bladeRidge";

export interface ICanoePaddleBuild {
  readonly blade: IPaddleBladeOutline;
}

export const CANOE_PADDLE_COLORS: Readonly<Record<CanoePaddleColored, string>> = {
  shaft: "#b7854d",
  blade: "#b7854d",
  grip: "#5d3c25",
};

export const CANOE_PADDLE_UNITS: Readonly<Record<CanoePaddleDimension, AutoMovieModelUnit>> = {
  length: "m",
  bladeLength: "m",
  bladeWidth: "m",
  gripSetback: "m",
  mass: "kg",
  shaftDiameter: "m",
  gripLength: "m",
  topGripLength: "m",
  topGripDiameter: "m",
  bladeThickness: "m",
  bladeRidge: "m",
};

export const CANOE_PADDLE_BUILD: Readonly<ICanoePaddleBuild> = { blade: SHARED_PADDLE_BLADE };

export const CANOE_PADDLE_REFERENCE: Readonly<Partial<Record<CanoePaddleDimension, number>>> = {
  gripSetback: 0.24,
  shaftDiameter: 0.031,
  gripLength: 0.14,
  topGripLength: 0.11,
  topGripDiameter: 0.034,
  bladeThickness: 0.009,
  bladeRidge: 0.003,
};

const CANOE_PADDLE_SOURCE = {
  type: "web" as const,
  title: "Bending Branches Expedition Plus product specifications",
  address: "https://www.bendingbranches.com/products/expedition-plus" as const,
};

export const CANOE_PADDLE_BANDS: Readonly<Partial<Record<CanoePaddleDimension, IAutoMovieModelValue>>> = {
  length: AutoMovieArchetypeDraw.value("m", 56 * AutoMovieArchetypeUnits.INCH, CANOE_PADDLE_SOURCE),
  bladeLength: AutoMovieArchetypeDraw.value("m", 19 * AutoMovieArchetypeUnits.INCH, CANOE_PADDLE_SOURCE),
  bladeWidth: AutoMovieArchetypeDraw.value("m", 8.2 * AutoMovieArchetypeUnits.INCH, CANOE_PADDLE_SOURCE),
  mass: AutoMovieArchetypeDraw.value("kg", 0.68, CANOE_PADDLE_SOURCE),
};

export interface ICanoePaddlePartInput
  extends Readonly<Partial<Record<CanoePaddleDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly build?: Readonly<Partial<ICanoePaddleBuild>>;
  readonly colors?: Readonly<Partial<Record<CanoePaddleColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

const sum = (...terms: readonly E[]): E =>
  terms.length === 0 ? 0 : terms.length === 1 ? terms[0]! : AutoMovieArchetypeMeasure.sum([terms[0]!, terms[1]!, ...terms.slice(2)]);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const prod = (...factors: readonly E[]): E =>
  factors.length === 0 ? 1 : factors.length === 1 ? factors[0]! : AutoMovieArchetypeMeasure.product([factors[0]!, factors[1]!, ...factors.slice(2)]);
const half = (v: E): E => prod(0.5, v);
const neg = (v: E): E => prod(-1, v);

const idFrame = (xyz: readonly [E, E, E] = [0, 0, 0]): Frame => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const port = (frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort =>
  AutoMovieArchetypeLocalFrame.port(frame, accepts);
const anchor = (xyz: readonly [E, E, E]) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });

function paddleBladeHalf(
  material: AutoMovieArchetypeMatter.Kind,
  color: string,
  outline: IPaddleBladeOutline,
  size: Readonly<Record<"root" | "bladeLength" | "bladeWidth" | "bladeThickness" | "bladeRidge" | "shaftDiameter", E>>,
  way: -1 | 1,
  side: -1 | 1,
  drawing?: IAutoMoviePartLeaf["drawing"],
): IAutoMoviePartLeaf {
  const stations: readonly (readonly [E, E, E])[] = [
    [size.root, prod(outline.root, size.shaftDiameter), 0],
    ...[outline.shoulder, outline.round, { along: 1, ...outline.tip }].map(({ along, half: h, rise }) => [
      sum(size.root, prod(way, along, size.bladeLength)),
      prod(h, size.bladeWidth),
      prod(rise, size.bladeRidge),
    ] as const),
  ];
  return AutoMovieArchetypePart.leaf({
    element: {
      ...AutoMovieArchetypeMatter.shared(material),
      color,
      weight: { type: "allocated" },
      shape: {
        type: "loft",
        outer: stations.map(([x, reach, rise]) => {
          const z = prod(side, reach);
          return [
            { x, y: rise, z: 0 },
            { x, y: 0, z },
            { x, y: neg(size.bladeThickness), z },
            { x, y: diff(rise, size.bladeThickness), z: 0 },
          ];
        }),
      },
    },
    ports: { base: port(idFrame()) },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a single-blade wooden canoe paddle along X with its blade toward `-X` and T-grip at `+X`. */
export function declareCanoePaddlePart(params: ICanoePaddlePartInput = {}): IAutoMoviePartAssembly {
  const { build, colors: colorOverrides, drawings, ...stated } = params;
  const blade = build?.blade ?? CANOE_PADDLE_BUILD.blade;
  const colors: Readonly<Record<CanoePaddleColored, string>> = { ...CANOE_PADDLE_COLORS, ...colorOverrides };
  const defaults: Readonly<Record<CanoePaddleDimension, number>> = {
    length: CANOE_PADDLE_BANDS.length!.value,
    bladeLength: CANOE_PADDLE_BANDS.bladeLength!.value,
    bladeWidth: CANOE_PADDLE_BANDS.bladeWidth!.value,
    mass: CANOE_PADDLE_BANDS.mass!.value,
    gripSetback: CANOE_PADDLE_REFERENCE.gripSetback!,
    shaftDiameter: CANOE_PADDLE_REFERENCE.shaftDiameter!,
    gripLength: CANOE_PADDLE_REFERENCE.gripLength!,
    topGripLength: CANOE_PADDLE_REFERENCE.topGripLength!,
    topGripDiameter: CANOE_PADDLE_REFERENCE.topGripDiameter!,
    bladeThickness: CANOE_PADDLE_REFERENCE.bladeThickness!,
    bladeRidge: CANOE_PADDLE_REFERENCE.bladeRidge!,
  };
  const s = (name: CanoePaddleDimension): E => stated[name] ?? defaults[name];

  const length = s("length");
  const bladeLength = s("bladeLength");
  const bladeWidth = s("bladeWidth");
  const bladeThickness = s("bladeThickness");
  const bladeRidge = s("bladeRidge");
  const shaftDiameter = s("shaftDiameter");
  const gripSetback = s("gripSetback");
  const gripLength = s("gripLength");
  const topGripLength = s("topGripLength");
  const topGripDiameter = s("topGripDiameter");
  const mass = s("mass");

  const radius = half(shaftDiameter);
  const knob = half(topGripDiameter);
  const tip = prod(-0.5, length);
  const root = sum(tip, bladeLength);
  const crown = diff(half(length), knob);
  const along = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]);

  const bladeSizes = { root, bladeLength, bladeWidth, bladeThickness, bladeRidge, shaftDiameter };
  const shaftLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...AutoMovieArchetypeMatter.shared("birch"),
      color: colors.shaft,
      weight: { type: "allocated" },
      shape: { type: "strut", from: anchor([root, 0, 0]), to: anchor([crown, 0, 0]), radius },
    },
    ports: { base: port(idFrame()) },
    ...(drawings?.["body-shaft"] === undefined ? {} : { drawing: drawings["body-shaft"] }),
  });
  const topGripLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...AutoMovieArchetypeMatter.shared("birch"),
      color: colors.grip,
      weight: { type: "allocated" },
      shape: { type: "strut", from: anchor([crown, 0, prod(-0.5, topGripLength)]), to: anchor([crown, 0, half(topGripLength)]), radius: knob },
    },
    ports: { base: port(idFrame()) },
    ...(drawings?.["body-topGrip"] === undefined ? {} : { drawing: drawings["body-topGrip"] }),
  });

  const bladeFront = paddleBladeHalf("birch", colors.blade, blade, bladeSizes, -1, 1, drawings?.["body-bladeFront"]);
  const bladeBack = paddleBladeHalf("birch", colors.blade, blade, bladeSizes, -1, -1, drawings?.["body-bladeBack"]);

  const bodySites: Record<string, Site> = {
    shaft: AutoMovieArchetypeContact.grip({
      frame: { ...along, xyz: [half(sum(root, crown)), 0, 0] },
      length: diff(crown, root),
      radius,
    }),
    shaftGrip: AutoMovieArchetypeContact.grip({
      frame: { ...along, xyz: [sum(root, gripSetback), 0, 0] },
      length: gripLength,
      radius,
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([crown, 0, 0], [1, 0, 0], [0, 0, 1]),
      length: topGripLength,
      radius: knob,
    }),
    tip: AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.facing([tip, 0, 0], [-1, 0, 0]),
      width: prod(2 * blade.tip.half, bladeWidth),
      depth: bladeThickness,
    }),
  };

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: port(idFrame(), "both") }, bodySites)),
      shaft: AutoMovieArchetypePart.use(shaftLeaf),
      topGrip: AutoMovieArchetypePart.use(topGripLeaf),
      bladeFront: AutoMovieArchetypePart.use(bladeFront),
      bladeBack: AutoMovieArchetypePart.use(bladeBack),
    },
    joins: {
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "base"), AutoMovieArchetypePart.ref("shaft", "base")),
      topGrip: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "base"), AutoMovieArchetypePart.ref("topGrip", "base")),
      bladeFront: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "base"), AutoMovieArchetypePart.ref("bladeFront", "base")),
      bladeBack: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "base"), AutoMovieArchetypePart.ref("bladeBack", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
    sites: {
      shaft: AutoMovieArchetypePart.ref("body", "shaft"),
      shaftGrip: AutoMovieArchetypePart.ref("body", "shaftGrip"),
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      tip: AutoMovieArchetypePart.ref("body", "tip"),
    },
    totalKg: mass,
  });
}
