import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeEscalator } from "../../../templates/architecture/AutoMovieArchetypeEscalator";
import { ESCALATOR_CONSTANTS } from "./ESCALATOR_CONSTANTS";
const { ESCALATOR_BANDS, ESCALATOR_BUILD, ESCALATOR_COLORS, ESCALATOR_REFERENCE, ESCALATOR_TRANSITIONS, ESCALATOR_UNITS } = ESCALATOR_CONSTANTS;

type Dimension = AutoMovieArchetypeEscalator.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const sin = AutoMovieArchetypeMeasure.sin;
const cos = AutoMovieArchetypeMeasure.cos;
const tan = AutoMovieArchetypeMeasure.tan;
const ratio = AutoMovieArchetypeMeasure.ratio;
const qty = AutoMovieArchetypeMeasure.quantity;
const SHEET_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.03 });
const RAIL_DRAWING = AutoMovieArchetypeFinish.turned({ meridian: [[0.92, 0], [1, 0.04], [1, 0.96], [0.92, 1]] });

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function boxLeaf(w: M, h: M, d: M, material: string, color: string, share: number, options: { readonly opacity?: number; readonly drawing?: IAutoMoviePartLeaf["drawing"] } = {}): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape: { type: "box", width: w, height: h, depth: d }, material, color, ...(options.opacity === undefined ? {} : { opacity: options.opacity }), weight: { type: "allocated", share } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(options.drawing === undefined ? {} : { drawing: options.drawing }),
  });
}

function ratedChoices(
  incline: number | M,
  speed: number | M,
): Readonly<Record<string, IAutoMovieModelOption<Dimension>>> {
  const riseLimit = AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The upper floor lies above the lower one.");
  const low: IAutoMovieModelOption<Dimension> = {
    limits: { rise: { ...riseLimit, maximum: ESCALATOR_TRANSITIONS.threshold } },
    figures: ESCALATOR_TRANSITIONS.low,
  };
  const ratings: Readonly<Record<string, IAutoMovieModelOption<Dimension>>> = {
    "0.5": {
      choices: {
        storey: {
          options: {
            low,
            high: {
              limits: { rise: { ...riseLimit, minimum: ESCALATOR_TRANSITIONS.threshold, open: "minimum" } },
              figures: ESCALATOR_TRANSITIONS.high,
            },
          },
        },
      },
    },
    "0.65": { limits: { rise: riseLimit }, figures: ESCALATOR_TRANSITIONS[0.65] },
    "0.75": { limits: { rise: riseLimit }, figures: ESCALATOR_TRANSITIONS[0.75] },
  };
  const speedKey = String(typeof speed === "number" ? speed : ESCALATOR_REFERENCE.speed);
  void incline;
  const choices = { speed: { value: speedKey, options: ratings } };
  return {
    "27.3": { figures: { incline: 27.3 }, choices },
    "30": { figures: { incline: 30 }, choices },
    "35": {
      figures: { incline: 35 },
      choices: { speed: { value: speedKey, options: { "0.5": low } } },
    },
  };
}

/** Declare an escalator truss, landings, skirts, balustrades, handrails, transition curves and run channel. */
export function declareEscalatorPart(params: AutoMovieArchetypeEscalator.IPartParams = {}): IAutoMoviePartAssembly {
  const r = ESCALATOR_REFERENCE;
  const build = {
    pitch: params.build?.pitch ?? ESCALATOR_BUILD.pitch,
    turn: params.build?.turn ?? ESCALATOR_BUILD.turn,
    skirt: { ...ESCALATOR_BUILD.skirt, ...params.build?.skirt },
    balustrade: { ...ESCALATOR_BUILD.balustrade, ...params.build?.balustrade },
  };
  const colors = { ...ESCALATOR_COLORS, ...params.colors };

  const custom = params.transition !== undefined;
  const fixed: Record<string, number> = {};
  const bindings: Record<string, M> = {};
  const measure = (name: Dimension, value: M): M => {
    if (typeof value === "number") {
      fixed[name] = value;
      return value;
    }
    bindings[name] = value;
    return qty(name);
  };
  measure("rise", params.rise ?? r.rise);
  const width = measure("width", params.width ?? r.width);
  const handrail = measure("handrail", params.handrail ?? r.handrail);
  const incline: M = params.incline ?? r.incline;
  const speed: M = params.speed ?? r.speed;
  const landing = measure("landing", params.landing ?? r.landing);
  const railOffset = measure("railOffset", params.railOffset ?? r.railOffset);
  const railDiameter = measure("railDiameter", params.railDiameter ?? r.railDiameter);
  const mass = measure("mass", params.mass ?? r.mass);
  const plate: M = 0.05;

  const qIncline = qty<Dimension>("incline");
  const qLowerRadius = qty<Dimension>("lowerRadius");
  const qUpperRadius = qty<Dimension>("upperRadius");
  const qFlat: M = params.flat !== undefined ? measure("flat", params.flat) : qty("flat");
  const qLowerRise = diff<Dimension>(qLowerRadius, mul<Dimension>([qLowerRadius, cos<Dimension>(qIncline)]));
  const qUpperRise = diff<Dimension>(qUpperRadius, mul<Dimension>([qUpperRadius, cos<Dimension>(qIncline)]));
  const qLowerRun = mul<Dimension>([qLowerRadius, sin<Dimension>(qIncline)]);
  const qUpperRun = mul<Dimension>([qUpperRadius, sin<Dimension>(qIncline)]);
  const qTangentRise = diff<Dimension>(qty<Dimension>("rise"), sum<Dimension>([qLowerRise, qUpperRise]));
  const qTangentRun = ratio<Dimension>(qTangentRise, tan<Dimension>(qIncline));
  const qTangentLength = ratio<Dimension>(qTangentRise, sin<Dimension>(qIncline));
  const qTopZ: M = sum([qFlat, qLowerRun, qTangentRun, qUpperRun]);
  const qFootZ: M = sum([qFlat, qLowerRun]);
  const qHeadZ: M = sum([qFootZ, qTangentRun]);
  const qHeadY: M = diff(qty("rise"), qUpperRise);

  const side: M = mul([0.5, width]);
  const railX: M = sum([side, railOffset]);
  const across: M = mul([2, railX]);
  const drop: M = sum([mul([2, build.turn]), build.pitch]);
  const panelH: M = diff(handrail, build.skirt.above);

  // Each bend spans its tangent points along the chord at half the incline.
  const bendAngle = mul([0.5, qIncline]);
  const bendNormal: P = [0, cos(bendAngle), mul([-1, sin(bendAngle)])];
  const sitesMap: Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>> = {
    lowerLanding: AutoMovieArchetypeContact.pad({ width, depth: landing, frame: place([0, 0, mul([-0.5, landing])], [0, 1, 0], [1, 0, 0]) }),
    lowerRun: AutoMovieArchetypeContact.pad({ width, depth: qFlat, frame: place([0, 0, mul([0.5, qFlat])], [0, 1, 0], [1, 0, 0]) }),
    lowerCurve: AutoMovieArchetypeContact.point({ frame: place([0, 0, qFlat]) }),
    lowerBend: AutoMovieArchetypeContact.pad({
      width,
      depth: mul([2, qLowerRadius, sin(bendAngle)]),
      frame: place([0, mul([0.5, qLowerRise]), sum([qFlat, mul([0.5, qLowerRun])])], bendNormal, [1, 0, 0]),
    }),
    inclineFoot: AutoMovieArchetypeContact.point({ frame: place([0, qLowerRise, qFootZ]) }),
    incline: AutoMovieArchetypeContact.pad({
      width,
      depth: qTangentLength,
      frame: place([0, sum([qLowerRise, mul([0.5, qTangentRise])]), sum([qFootZ, mul([0.5, qTangentRun])])], [0, cos(qIncline), mul([-1, sin(qIncline)])], [1, 0, 0]),
    }),
    inclineHead: AutoMovieArchetypeContact.point({ frame: place([0, qHeadY, qHeadZ]) }),
    upperBend: AutoMovieArchetypeContact.pad({
      width,
      depth: mul([2, qUpperRadius, sin(bendAngle)]),
      frame: place([0, sum([qHeadY, mul([0.5, qUpperRise])]), sum([qHeadZ, mul([0.5, qUpperRun])])], bendNormal, [1, 0, 0]),
    }),
    upperCurve: AutoMovieArchetypeContact.point({ frame: place([0, qty("rise"), qTopZ]) }),
    upperRun: AutoMovieArchetypeContact.pad({ width, depth: qFlat, frame: place([0, qty("rise"), sum([qTopZ, mul([0.5, qFlat])])], [0, 1, 0], [1, 0, 0]) }),
    upperLanding: AutoMovieArchetypeContact.pad({ width, depth: landing, frame: place([0, qty("rise"), sum([qTopZ, qFlat, mul([0.5, landing])])], [0, 1, 0], [1, 0, 0]) }),
  };
  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    lowerLandingSolid: { frame: place([0, mul([-0.5, plate]), mul([-0.5, landing])]), accepts: "support" },
    upperLandingSolid: { frame: place([0, diff(qty("rise"), mul([0.5, plate])), sum([qTopZ, qFlat, mul([0.5, landing])])]), accepts: "support" },
    inclineDeck: { frame: place([0, sum([qLowerRise, mul([0.5, qTangentRise])]), sum([qFootZ, mul([0.5, qTangentRun])])], [0, cos(qIncline), mul([-1, sin(qIncline)])], [1, 0, 0]), accepts: "support" },
  };
  for (const [k, s] of Object.entries(sitesMap)) framePorts[k] = { frame: s.frame, accepts: "support" };

  const uses: Record<string, IAutoMoviePartUse> = {
    lowerLandingSolid: AutoMovieArchetypePart.use(boxLeaf(across, plate, landing, "steel", colors.landings, 2, { drawing: SHEET_DRAWING })),
    upperLandingSolid: AutoMovieArchetypePart.use(boxLeaf(across, plate, landing, "steel", colors.landings, 2, { drawing: SHEET_DRAWING })),
    inclineDeck: AutoMovieArchetypePart.use(boxLeaf(width, drop, qTangentLength, "steel", colors.steps, 4)),
  };
  const joins: Record<string, IAutoMoviePartFixed> = {
    lowerLandingSolid: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("truss", "lowerLandingSolid"), AutoMovieArchetypePart.ref("lowerLandingSolid", "origin")),
    upperLandingSolid: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("truss", "upperLandingSolid"), AutoMovieArchetypePart.ref("upperLandingSolid", "origin")),
    inclineDeck: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("truss", "inclineDeck"), AutoMovieArchetypePart.ref("inclineDeck", "origin")),
  };
  for (const [sideName, sign] of [["left", 1], ["right", -1]] as const) {
    const sx: M = mul([sign, railX]);
    const skirtX: M = mul([sign, sum([side, build.skirt.gap, mul([0.5, build.skirt.thickness])])]);
    const panelX: M = mul([sign, diff(railX, mul([0.5, build.balustrade.thickness]))]);
    const site = AutoMovieArchetypeContact.grip({ length: qFlat, radius: mul([0.5, railDiameter]), frame: place([sx, handrail, mul([0.5, qFlat])], [0, 1, 0], [0, 0, 1]) });
    sitesMap[`${sideName}Handrail`] = site;
    framePorts[`${sideName}Handrail`] = { frame: site.frame, accepts: "support" };
    framePorts[`${sideName}Skirt`] = { frame: place([skirtX, sum([qLowerRise, mul([0.5, qTangentRise])]), sum([qFootZ, mul([0.5, qTangentRun])])], [0, cos(qIncline), mul([-1, sin(qIncline)])], [1, 0, 0]), accepts: "support" };
    framePorts[`${sideName}Panel`] = { frame: place([panelX, sum([qLowerRise, mul([0.5, qTangentRise]), build.skirt.above, mul([0.5, panelH])]), sum([qFootZ, mul([0.5, qTangentRun])])], [0, cos(qIncline), mul([-1, sin(qIncline)])], [1, 0, 0]), accepts: "support" };
    framePorts[`${sideName}Rail`] = { frame: place([sx, handrail, 0], [0, 0, 1], [1, 0, 0]), accepts: "support" };
    uses[`${sideName}Skirt`] = AutoMovieArchetypePart.use(boxLeaf(build.skirt.thickness, sum([drop, build.skirt.above]), qTangentLength, "steel", colors.skirts, 1.5));
    uses[`${sideName}Panel`] = AutoMovieArchetypePart.use(boxLeaf(build.balustrade.thickness, panelH, qTangentLength, "glass", colors.panels, 0.8, { opacity: build.balustrade.opacity }));
    uses[`${sideName}Rail`] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "tube", stations: [{ y: 0, outer: mul([0.5, railDiameter]) }, { y: qFlat, outer: mul([0.5, railDiameter]) }] }, material: "rubber", color: colors.rails, weight: { type: "allocated", share: 1 } },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        drawing: RAIL_DRAWING,
      }),
    );
    joins[`${sideName}Skirt`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("truss", `${sideName}Skirt`), AutoMovieArchetypePart.ref(`${sideName}Skirt`, "origin"));
    joins[`${sideName}Panel`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("truss", `${sideName}Panel`), AutoMovieArchetypePart.ref(`${sideName}Panel`, "origin"));
    joins[`${sideName}Rail`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("truss", `${sideName}Rail`), AutoMovieArchetypePart.ref(`${sideName}Rail`, "origin"));
  }
  uses.truss = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, sitesMap));

  const exportedPorts = Object.fromEntries([
    ["base", AutoMovieArchetypePart.ref("truss", "base")],
    ...Object.keys(sitesMap).map((k) => [k, AutoMovieArchetypePart.ref("truss", k)] as const),
  ]);
  const exportedSites = Object.fromEntries(
    Object.keys(sitesMap).map((k) => [k, AutoMovieArchetypePart.ref("truss", k)] as const),
  );
  if (custom) {
    measure("incline", incline);
    fixed.level = params.transition.level;
    fixed.upperRadius = params.transition.upperRadius;
    fixed.lowerRadius = params.transition.lowerRadius;
  }
  const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [
    { terms: { tangentRise: 1 }, minimum: 0, reason: "The two transitions leave an incline between them." },
    { terms: { handrail: 1 }, minimum: build.skirt.above, open: "minimum", reason: "The handrail runs above the deck beside the steps." },
  ];

  return AutoMovieArchetypePart.assemble({
    base: "truss",
    ...(Object.keys(bindings).length === 0 ? {} : { bindings }),
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "escalator",
      units: ESCALATOR_UNITS,
      bands: custom
        ? { width: ESCALATOR_BANDS.width, handrail: ESCALATOR_BANDS.handrail }
        : ESCALATOR_BANDS,
      fixed,
      laws: {
        flat: mul<Dimension>([qty("level"), build.pitch]),
        halfIncline: mul<Dimension>([0.5, qIncline]),
        lowerProjection: mul<Dimension>([qLowerRadius, cos(qIncline)]),
        upperProjection: mul<Dimension>([qUpperRadius, cos(qIncline)]),
        lowerRun: qLowerRun,
        upperRun: qUpperRun,
        tangentRise: qTangentRise,
        tangentLength: qTangentLength,
        tangentRun: qTangentRun,
      },
      limits: {
        mass: AutoMovieArchetypeDraw.limitPositive<Dimension>("kg", "Escalator mass."),
        ...(custom
          ? {
              rise: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The upper floor lies above the lower one."),
              incline: AutoMovieArchetypeDraw.limitRange<Dimension>("degrees", 0, 90, "The steps rise from level to less than upright.", { open: "both" }),
              level: AutoMovieArchetypeDraw.limitCount<Dimension>(1, "A level step lies before each comb."),
              flat: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The level steps have a run."),
              upperRadius: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The upper transition is a curve."),
              lowerRadius: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The lower transition is a curve."),
            }
          : {}),
      },
      constraints,
      ...(custom
        ? {}
        : {
            choices: {
              incline: {
                value: String(typeof incline === "number" ? incline : r.incline),
                options: ratedChoices(incline, speed),
              },
            },
          }),
    }),
    uses,
    joins,
    controls: { run: { channel: "run" } },
    ports: exportedPorts,
    sites: exportedSites,
    rig: {
      channels: [AutoMovieArchetypeCoupling.channel({ id: "run", unit: "m", range: null, rest: 0 })],
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({ id: "sides", across: "x", pairs: [["leftHandrail", "rightHandrail"]] }),
      ],
    },
    totalKg: mass,
  });
}
