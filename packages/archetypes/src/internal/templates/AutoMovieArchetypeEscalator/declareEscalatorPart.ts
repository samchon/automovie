import type {
  IAutoMovieModelDeclaration,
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
const { ESCALATOR_BANDS, ESCALATOR_BUILD, ESCALATOR_COLORS, ESCALATOR_REFERENCE, ESCALATOR_UNITS } = ESCALATOR_CONSTANTS;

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

/** Declare an escalator truss, landings, skirts, balustrades, handrails, stepped band and run channel. */
export function declareEscalatorPart(params: AutoMovieArchetypeEscalator.IPartParams = {}): IAutoMoviePartAssembly {
  const r = ESCALATOR_REFERENCE;
  const build = {
    pitch: params.build?.pitch ?? ESCALATOR_BUILD.pitch,
    turn: params.build?.turn ?? ESCALATOR_BUILD.turn,
    skirt: { ...ESCALATOR_BUILD.skirt, ...params.build?.skirt },
    balustrade: { ...ESCALATOR_BUILD.balustrade, ...params.build?.balustrade },
  };
  const colors = { ...ESCALATOR_COLORS, ...params.colors };

  const rise: M = params.rise ?? r.rise;
  const width: M = params.width ?? r.width;
  const handrail: M = params.handrail ?? r.handrail;
  const incline: M = params.incline ?? r.incline;
  const speed: M = params.speed ?? r.speed;
  const landing: M = params.landing ?? r.landing;
  const railOffset: M = params.railOffset ?? r.railOffset;
  const railDiameter: M = params.railDiameter ?? r.railDiameter;
  const flat: M = params.flat ?? r.flat;
  const mass: M = params.mass ?? r.mass;
  const plate: M = 0.05;

  const side: M = mul([0.5, width]);
  const railX: M = sum([side, railOffset]);
  const across: M = mul([2, railX]);
  const run: M = ratio(rise, tan(incline));
  const climb: M = ratio(rise, sin(incline));
  const drop: M = sum([mul([2, build.turn]), build.pitch]);
  const topZ: M = sum([flat, run]);
  const panelH: M = diff(handrail, build.skirt.above);

  const sitesMap: Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>> = {
    lowerLanding: AutoMovieArchetypeContact.pad({ width, depth: landing, frame: place([0, 0, mul([-0.5, landing])], [0, 1, 0], [1, 0, 0]) }),
    lowerRun: AutoMovieArchetypeContact.pad({ width, depth: flat, frame: place([0, 0, mul([0.5, flat])], [0, 1, 0], [1, 0, 0]) }),
    lowerCurve: AutoMovieArchetypeContact.point({ frame: place([0, 0, flat]) }),
    lowerBend: AutoMovieArchetypeContact.point({ frame: place([0, 0, flat]) }),
    inclineFoot: AutoMovieArchetypeContact.point({ frame: place([0, 0, flat]) }),
    incline: AutoMovieArchetypeContact.pad({ width, depth: climb, frame: place([0, mul([0.5, rise]), sum([flat, mul([0.5, run])])], [0, cos(incline), mul([-1, sin(incline)])], [1, 0, 0]) }),
    inclineHead: AutoMovieArchetypeContact.point({ frame: place([0, rise, topZ]) }),
    upperBend: AutoMovieArchetypeContact.point({ frame: place([0, rise, topZ]) }),
    upperCurve: AutoMovieArchetypeContact.point({ frame: place([0, rise, topZ]) }),
    upperRun: AutoMovieArchetypeContact.pad({ width, depth: flat, frame: place([0, rise, sum([topZ, mul([0.5, flat])])], [0, 1, 0], [1, 0, 0]) }),
    upperLanding: AutoMovieArchetypeContact.pad({ width, depth: landing, frame: place([0, rise, sum([topZ, flat, mul([0.5, landing])])], [0, 1, 0], [1, 0, 0]) }),
  };
  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    lowerLandingSolid: { frame: place([0, mul([-0.5, plate]), mul([-0.5, landing])]), accepts: "support" },
    upperLandingSolid: { frame: place([0, diff(rise, mul([0.5, plate])), sum([topZ, flat, mul([0.5, landing])])]), accepts: "support" },
    inclineDeck: { frame: place([0, mul([0.5, rise]), sum([flat, mul([0.5, run])])], [0, cos(incline), mul([-1, sin(incline)])], [1, 0, 0]), accepts: "support" },
  };
  for (const [k, s] of Object.entries(sitesMap)) framePorts[k] = { frame: s.frame, accepts: "support" };

  const uses: Record<string, IAutoMoviePartUse> = {
    lowerLandingSolid: AutoMovieArchetypePart.use(boxLeaf(across, plate, landing, "steel", colors.landings, 2, { drawing: SHEET_DRAWING })),
    upperLandingSolid: AutoMovieArchetypePart.use(boxLeaf(across, plate, landing, "steel", colors.landings, 2, { drawing: SHEET_DRAWING })),
    inclineDeck: AutoMovieArchetypePart.use(boxLeaf(width, drop, climb, "steel", colors.steps, 4)),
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
    const site = AutoMovieArchetypeContact.grip({ length: flat, radius: mul([0.5, railDiameter]), frame: place([sx, handrail, mul([0.5, flat])], [0, 1, 0], [0, 0, 1]) });
    sitesMap[`${sideName}Handrail`] = site;
    framePorts[`${sideName}Handrail`] = { frame: site.frame, accepts: "support" };
    framePorts[`${sideName}Skirt`] = { frame: place([skirtX, mul([0.5, rise]), sum([flat, mul([0.5, run])])], [0, cos(incline), mul([-1, sin(incline)])], [1, 0, 0]), accepts: "support" };
    framePorts[`${sideName}Panel`] = { frame: place([panelX, sum([mul([0.5, rise]), build.skirt.above, mul([0.5, panelH])]), sum([flat, mul([0.5, run])])], [0, cos(incline), mul([-1, sin(incline)])], [1, 0, 0]), accepts: "support" };
    framePorts[`${sideName}Rail`] = { frame: place([sx, handrail, 0], [0, 0, 1], [1, 0, 0]), accepts: "support" };
    uses[`${sideName}Skirt`] = AutoMovieArchetypePart.use(boxLeaf(build.skirt.thickness, sum([drop, build.skirt.above]), climb, "steel", colors.skirts, 1.5));
    uses[`${sideName}Panel`] = AutoMovieArchetypePart.use(boxLeaf(build.balustrade.thickness, panelH, climb, "glass", colors.panels, 0.8, { opacity: build.balustrade.opacity }));
    uses[`${sideName}Rail`] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "tube", stations: [{ y: 0, outer: mul([0.5, railDiameter]) }, { y: flat, outer: mul([0.5, railDiameter]) }] }, material: "rubber", color: colors.rails, weight: { type: "allocated", share: 1 } },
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
  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ rise, width, handrail, incline, speed, landing, railOffset, railDiameter, flat, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }

  return AutoMovieArchetypePart.assemble({
    base: "truss",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "escalator",
      units: ESCALATOR_UNITS,
      bands: ESCALATOR_BANDS,
      fixed: numeric,
      limits: {
        rise: AutoMovieArchetypeDraw.limitPositive("m", "Escalator rise."),
        width: AutoMovieArchetypeDraw.limitPositive("m", "Escalator width."),
        handrail: AutoMovieArchetypeDraw.limitPositive("m", "Handrail height."),
        incline: AutoMovieArchetypeDraw.limitAngle(0, 45, "Escalator incline."),
        speed: AutoMovieArchetypeDraw.limitPositive("m/s", "Escalator band speed."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Escalator mass."),
      },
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
