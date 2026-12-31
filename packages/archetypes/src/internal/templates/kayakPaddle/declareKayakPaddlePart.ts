import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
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

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

export interface IKayakPaddleBladeOutline {
  readonly root: number;
  readonly shoulder: { readonly along: number; readonly half: number; readonly rise: number };
  readonly round: { readonly along: number; readonly half: number; readonly rise: number };
  readonly tip: { readonly half: number; readonly rise: number };
}

export interface IKayakPaddleBuild {
  readonly blade: IKayakPaddleBladeOutline;
  readonly ferrule: number;
}

export type KayakPaddleColored = "shaft" | "blade" | "ferrule";
export type KayakPaddleDimension =
  | "length" | "bladeLength" | "bladeWidth" | "gripSpacing" | "mass"
  | "shaftDiameter" | "gripLength" | "bladeThickness" | "bladeRidge"
  | "ferruleLength" | "featherTurn";

export const KAYAK_PADDLE_COLORS: Readonly<Record<KayakPaddleColored, string>> = {
  shaft: "#353b40",
  blade: "#e3af2b",
  ferrule: "#1d2023",
};

export const KAYAK_PADDLE_BUILD: Readonly<IKayakPaddleBuild> = {
  blade: {
    root: 0.75,
    shoulder: { along: 0.31, half: 0.5, rise: 1 },
    round: { along: 0.84, half: 0.47, rise: 0.82 },
    tip: { half: 0.33, rise: 0.18 },
  },
  ferrule: 1.16,
};

export const KAYAK_PADDLE_UNITS: Readonly<Record<KayakPaddleDimension, AutoMovieModelUnit>> = {
  length: "m",
  bladeLength: "m",
  bladeWidth: "m",
  gripSpacing: "m",
  mass: "kg",
  shaftDiameter: "m",
  gripLength: "m",
  bladeThickness: "m",
  bladeRidge: "m",
  ferruleLength: "m",
  featherTurn: "degrees",
};

export const KAYAK_PADDLE_REFERENCE: Readonly<Partial<Record<KayakPaddleDimension, number>>> = {
  gripSpacing: 0.54,
  shaftDiameter: 0.029,
  gripLength: 0.15,
  bladeThickness: 0.009,
  bladeRidge: 0.011,
  ferruleLength: 0.09,
  featherTurn: 90,
};

const KAYAK_PADDLE_SOURCE = {
  type: "web" as const,
  title: "Werner Skagit FG adjustable straight shaft",
  address: "https://wernerpaddles.com/products/werner-skagit-fg-adjustable-straight-shaft-kayak-paddle" as const,
};

export const KAYAK_PADDLE_BANDS: Readonly<Partial<Record<KayakPaddleDimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
  length: AutoMovieArchetypeDraw.band("m", 2.2, 2.6, KAYAK_PADDLE_SOURCE),
  bladeLength: AutoMovieArchetypeDraw.value("m", 0.49, KAYAK_PADDLE_SOURCE),
  bladeWidth: AutoMovieArchetypeDraw.value("m", 0.156, KAYAK_PADDLE_SOURCE),
  mass: AutoMovieArchetypeDraw.value("kg", 1.042, KAYAK_PADDLE_SOURCE),
};

export interface IKayakPaddlePartInput
  extends Readonly<Partial<Record<KayakPaddleDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly build?: Readonly<Partial<IKayakPaddleBuild>>;
  readonly colors?: Readonly<Partial<Record<KayakPaddleColored, string>>>;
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

function bladeHalf(
  color: string,
  outline: IKayakPaddleBladeOutline,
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
      ...AutoMovieArchetypeMatter.shared("epoxyGlassFibre"),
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

/**
 * Declare a straight kayak paddle along X with blades at both ends, a ferrule sleeve on the left
 * half (`body`) and a feathering hinge carrying the right half (`feather`).
 */
export function declareKayakPaddlePart(params: IKayakPaddlePartInput = {}): IAutoMoviePartAssembly {
  const { build, colors: colorOverrides, drawings, ...stated } = params;
  const blade = build?.blade ?? KAYAK_PADDLE_BUILD.blade;
  const ferrule = build?.ferrule ?? KAYAK_PADDLE_BUILD.ferrule;
  const colors: Readonly<Record<KayakPaddleColored, string>> = { ...KAYAK_PADDLE_COLORS, ...colorOverrides };
  const defaults: Readonly<Record<KayakPaddleDimension, number>> = {
    length: 0.5 * ((KAYAK_PADDLE_BANDS.length as IAutoMovieModelBand).minimum + (KAYAK_PADDLE_BANDS.length as IAutoMovieModelBand).maximum),
    bladeLength: (KAYAK_PADDLE_BANDS.bladeLength as IAutoMovieModelValue).value,
    bladeWidth: (KAYAK_PADDLE_BANDS.bladeWidth as IAutoMovieModelValue).value,
    mass: (KAYAK_PADDLE_BANDS.mass as IAutoMovieModelValue).value,
    gripSpacing: KAYAK_PADDLE_REFERENCE.gripSpacing!,
    shaftDiameter: KAYAK_PADDLE_REFERENCE.shaftDiameter!,
    gripLength: KAYAK_PADDLE_REFERENCE.gripLength!,
    bladeThickness: KAYAK_PADDLE_REFERENCE.bladeThickness!,
    bladeRidge: KAYAK_PADDLE_REFERENCE.bladeRidge!,
    ferruleLength: KAYAK_PADDLE_REFERENCE.ferruleLength!,
    featherTurn: KAYAK_PADDLE_REFERENCE.featherTurn!,
  };
  const s = (name: KayakPaddleDimension): E => stated[name] ?? defaults[name];

  const length = s("length");
  const bladeLength = s("bladeLength");
  const bladeWidth = s("bladeWidth");
  const bladeThickness = s("bladeThickness");
  const bladeRidge = s("bladeRidge");
  const shaftDiameter = s("shaftDiameter");
  const gripSpacing = s("gripSpacing");
  const gripLength = s("gripLength");
  const ferruleLength = s("ferruleLength");
  const featherTurn = s("featherTurn");
  const mass = s("mass");

  const radius = half(shaftDiameter);
  const shoulder = diff(half(length), bladeLength);
  const sleeve = half(ferruleLength);

  const halfSites = (name: "left" | "right", way: 1 | -1): Record<string, Site> => {
    const along = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [way > 0 ? -1 : 1, 0, 0]);
    return {
      [`${name}ShaftGrip`]: AutoMovieArchetypeContact.grip({
        frame: { ...along, xyz: [prod(0.5, way, sum(shoulder, sleeve)), 0, 0] },
        length: diff(shoulder, sleeve),
        radius,
      }),
      [`${name}Grip`]: AutoMovieArchetypeContact.grip({
        frame: { ...along, xyz: [prod(0.5, way, gripSpacing), 0, 0] },
        length: gripLength,
        radius,
      }),
      [`${name}Tip`]: AutoMovieArchetypeContact.pad({
        frame: AutoMovieArchetypeLocalFrame.facing([prod(0.5, way, length), 0, 0], [way > 0 ? 1 : -1, 0, 0]),
        width: prod(2 * blade.tip.half, bladeWidth),
        depth: bladeThickness,
      }),
    };
  };

  const leftRoot = shoulder;
  const rightRoot = neg(shoulder);
  const leftShaft = AutoMovieArchetypePart.leaf({
    element: {
      ...AutoMovieArchetypeMatter.shared("epoxyGlassFibre"),
      color: colors.shaft,
      weight: { type: "allocated" },
      shape: { type: "strut", from: anchor([0, 0, 0]), to: anchor([leftRoot, 0, 0]), radius },
    },
    ports: { base: port(idFrame()) },
    ...(drawings?.["body-shaft"] === undefined ? {} : { drawing: drawings["body-shaft"] }),
  });
  const ferruleLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...AutoMovieArchetypeMatter.shared("epoxyGlassFibre"),
      color: colors.ferrule,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: prod(0.5, ferrule, shaftDiameter), inner: radius },
          { y: ferruleLength, outer: prod(0.5, ferrule, shaftDiameter), inner: radius },
        ],
      },
    },
    ports: { base: port(idFrame()) },
    ...(drawings?.["body-ferrule"] === undefined ? {} : { drawing: drawings["body-ferrule"] }),
  });
  const rightShaft = AutoMovieArchetypePart.leaf({
    element: {
      ...AutoMovieArchetypeMatter.shared("epoxyGlassFibre"),
      color: colors.shaft,
      weight: { type: "allocated" },
      shape: { type: "strut", from: anchor([0, 0, 0]), to: anchor([rightRoot, 0, 0]), radius },
    },
    ports: { base: port(idFrame()) },
    ...(drawings?.["feather-shaft"] === undefined ? {} : { drawing: drawings["feather-shaft"] }),
  });

  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: port(idFrame(), "both"),
    ferruleMount: port(AutoMovieArchetypeLocalFrame.facing([neg(sleeve), 0, 0], [1, 0, 0]), "support"),
    featherPivot: port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0]), "support"),
  };
  const bodySites = halfSites("left", 1);
  const featherSites = halfSites("right", -1);

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites)),
      leftShaft: AutoMovieArchetypePart.use(leftShaft),
      leftBladeFront: AutoMovieArchetypePart.use(bladeHalf(colors.blade, blade, { root: leftRoot, bladeLength, bladeWidth, bladeThickness, bladeRidge, shaftDiameter }, 1, 1, drawings?.["body-bladeFront"])),
      leftBladeBack: AutoMovieArchetypePart.use(bladeHalf(colors.blade, blade, { root: leftRoot, bladeLength, bladeWidth, bladeThickness, bladeRidge, shaftDiameter }, 1, -1, drawings?.["body-bladeBack"])),
      ferrule: AutoMovieArchetypePart.use(ferruleLeaf),
      feather: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: port(idFrame(), "base") }, featherSites)),
      rightShaft: AutoMovieArchetypePart.use(rightShaft),
      rightBladeFront: AutoMovieArchetypePart.use(bladeHalf(colors.blade, blade, { root: rightRoot, bladeLength, bladeWidth, bladeThickness, bladeRidge, shaftDiameter }, -1, 1, drawings?.["feather-bladeFront"])),
      rightBladeBack: AutoMovieArchetypePart.use(bladeHalf(colors.blade, blade, { root: rightRoot, bladeLength, bladeWidth, bladeThickness, bladeRidge, shaftDiameter }, -1, -1, drawings?.["feather-bladeBack"])),
    },
    joins: {
      leftShaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "base"), AutoMovieArchetypePart.ref("leftShaft", "base")),
      leftBladeFront: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "base"), AutoMovieArchetypePart.ref("leftBladeFront", "base")),
      leftBladeBack: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "base"), AutoMovieArchetypePart.ref("leftBladeBack", "base")),
      ferrule: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "ferruleMount"), AutoMovieArchetypePart.ref("ferrule", "base")),
      feather: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("body", "featherPivot"),
        AutoMovieArchetypePart.ref("feather", "base"),
        [neg(featherTurn), featherTurn],
        { home: 0 },
      ),
      rightShaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("feather", "base"), AutoMovieArchetypePart.ref("rightShaft", "base")),
      rightBladeFront: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("feather", "base"), AutoMovieArchetypePart.ref("rightBladeFront", "base")),
      rightBladeBack: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("feather", "base"), AutoMovieArchetypePart.ref("rightBladeBack", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
    sites: {
      leftShaftGrip: AutoMovieArchetypePart.ref("body", "leftShaftGrip"),
      leftGrip: AutoMovieArchetypePart.ref("body", "leftGrip"),
      leftTip: AutoMovieArchetypePart.ref("body", "leftTip"),
      rightShaftGrip: AutoMovieArchetypePart.ref("feather", "rightShaftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("feather", "rightGrip"),
      rightTip: AutoMovieArchetypePart.ref("feather", "rightTip"),
    },
    controls: { feather: { joint: "feather" } },
    totalKg: mass,
    rig: {
      restPairs: [
        { from: "leftShaftGrip", to: "rightShaftGrip" },
        { from: "leftGrip", to: "rightGrip" },
        { from: "leftTip", to: "rightTip" },
      ],
    },
  });
}
