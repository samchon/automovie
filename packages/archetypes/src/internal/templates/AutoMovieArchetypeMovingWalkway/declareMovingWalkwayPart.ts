import type {
  IAutoMovieModelConstraint,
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
import { AutoMovieArchetypeCourse } from "../../../templates/mechanisms/AutoMovieArchetypeCourse";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeMovingWalkway } from "../../../templates/architecture/AutoMovieArchetypeMovingWalkway";
import { MOVING_WALKWAY_CONSTANTS } from "./MOVING_WALKWAY_CONSTANTS";
const { MOVING_WALKWAY_BANDS, MOVING_WALKWAY_BUILD, MOVING_WALKWAY_COLORS, MOVING_WALKWAY_REFERENCE, MOVING_WALKWAY_SIDES, MOVING_WALKWAY_UNITS } = MOVING_WALKWAY_CONSTANTS;

type Dimension = AutoMovieArchetypeMovingWalkway.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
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

/** Declare a horizontal moving walkway with landings, skirts, balustrades, handrails and pallet band. */
export function declareMovingWalkwayPart(params: AutoMovieArchetypeMovingWalkway.IPartParams = {}): IAutoMoviePartAssembly {
  const r = MOVING_WALKWAY_REFERENCE;
  const { pitch, turn } = { ...MOVING_WALKWAY_BUILD, ...params.pallets };
  const skirt = { ...MOVING_WALKWAY_SIDES.skirt, ...params.sides?.skirt };
  const balustrade = { ...MOVING_WALKWAY_SIDES.balustrade, ...params.sides?.balustrade };
  const colors = { ...MOVING_WALKWAY_COLORS, ...params.colors };

  const length: M = params.length ?? r.length;
  const width: M = params.width ?? r.width;
  const handrail: M = params.handrail ?? r.handrail;
  const plate: M = params.plate ?? r.plate;
  const landing: M = params.landing ?? r.landing;
  const railOffset: M = params.railOffset ?? r.railOffset;
  const railDiameter: M = params.railDiameter ?? r.railDiameter;
  const mass: M = params.mass ?? r.mass;

  const drop: M = mul([2, turn]);
  const across: M = sum([width, mul([2, railOffset])]);
  const halfW: M = mul([0.5, width]);
  const railX: M = sum([halfW, railOffset]);
  const halfLen: M = mul([0.5, length]);
  const panelH: M = diff(handrail, skirt.above);

  const entrySite = AutoMovieArchetypeContact.pad({ width, depth: landing, frame: place([0, 0, mul([-0.5, landing])], [0, 1, 0], [1, 0, 0]) });
  const exitSite = AutoMovieArchetypeContact.pad({ width, depth: landing, frame: place([0, 0, sum([length, mul([0.5, landing])])], [0, 1, 0], [1, 0, 0]) });
  const bandSite = AutoMovieArchetypeContact.pad({ width, depth: length, frame: place([0, 0, halfLen], [0, 1, 0], [1, 0, 0]) });
  const bodySites: Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>> = {
    entryLanding: entrySite,
    exitLanding: exitSite,
    band: bandSite,
  };

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    entryLanding: { frame: place([0, mul([-0.5, plate]), mul([-0.5, landing])]), accepts: "support" },
    exitLanding: { frame: place([0, mul([-0.5, plate]), sum([length, mul([0.5, landing])])]), accepts: "support" },
    soffit: { frame: place([0, diff(mul([-1, drop]), mul([0.5, skirt.thickness])), halfLen]), accepts: "support" },
    entrySite: { frame: entrySite.frame, accepts: "support" },
    exitSite: { frame: exitSite.frame, accepts: "support" },
    bandSite: { frame: bandSite.frame, accepts: "support" },
    pallets: { frame: place([0, 0, 0]), accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    entryLanding: AutoMovieArchetypePart.use(boxLeaf(across, plate, landing, "steel", colors.landings, 2, { drawing: SHEET_DRAWING })),
    exitLanding: AutoMovieArchetypePart.use(boxLeaf(across, plate, landing, "steel", colors.landings, 2, { drawing: SHEET_DRAWING })),
    soffit: AutoMovieArchetypePart.use(boxLeaf(across, skirt.thickness, sum([length, mul([2, landing])]), "steel", colors.skirts, 3)),
    pallets: AutoMovieArchetypePart.use(AutoMovieArchetypeCourse.part({
      member: AutoMovieArchetypePart.use(boxLeaf(width, plate, pitch, "steel", colors.pallets, 0.4)),
      course: {
        shape: { type: "line", along: "z", align: "min", length, space: "evenly" },
        spacing: { least: pitch },
        first: 1,
      },
    })),
  };
  const joins: Record<string, IAutoMoviePartFixed> = {
    entryLanding: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("truss", "entryLanding"), AutoMovieArchetypePart.ref("entryLanding", "origin")),
    exitLanding: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("truss", "exitLanding"), AutoMovieArchetypePart.ref("exitLanding", "origin")),
    soffit: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("truss", "soffit"), AutoMovieArchetypePart.ref("soffit", "origin")),
    pallets: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("truss", "pallets"), AutoMovieArchetypePart.ref("pallets", "base")),
  };
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const sx: M = mul([sign, railX]);
    const skirtX: M = mul([sign, sum([halfW, skirt.gap, mul([0.5, skirt.thickness])])]);
    const panelX: M = mul([sign, diff(railX, mul([0.5, balustrade.thickness]))]);
    const site = AutoMovieArchetypeContact.grip({ length, radius: mul([0.5, railDiameter]), frame: place([sx, handrail, halfLen], [0, 1, 0], [0, 0, 1]) });
    bodySites[`${side}Handrail`] = site;
    framePorts[`${side}Skirt`] = { frame: place([skirtX, mul([0.5, diff(skirt.above, drop)]), halfLen]), accepts: "support" };
    framePorts[`${side}Panel`] = { frame: place([panelX, sum([skirt.above, mul([0.5, panelH])]), halfLen]), accepts: "support" };
    framePorts[`${side}Rail`] = { frame: place([sx, handrail, 0], [0, 0, 1], [1, 0, 0]), accepts: "support" };
    framePorts[`${side}Handrail`] = { frame: site.frame, accepts: "support" };
    uses[`${side}Skirt`] = AutoMovieArchetypePart.use(boxLeaf(skirt.thickness, sum([drop, skirt.above]), length, "steel", colors.skirts, 1.5));
    uses[`${side}Panel`] = AutoMovieArchetypePart.use(boxLeaf(balustrade.thickness, panelH, length, "glass", colors.panels, 1, { opacity: balustrade.opacity }));
    uses[`${side}Rail`] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "tube", stations: [{ y: 0, outer: mul([0.5, railDiameter]) }, { y: length, outer: mul([0.5, railDiameter]) }] }, material: "rubber", color: colors.rails, weight: { type: "allocated", share: 0.4 } },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        drawing: RAIL_DRAWING,
      }),
    );
    joins[`${side}Skirt`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("truss", `${side}Skirt`), AutoMovieArchetypePart.ref(`${side}Skirt`, "origin"));
    joins[`${side}Panel`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("truss", `${side}Panel`), AutoMovieArchetypePart.ref(`${side}Panel`, "origin"));
    joins[`${side}Rail`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("truss", `${side}Rail`), AutoMovieArchetypePart.ref(`${side}Rail`, "origin"));
  }
  uses.truss = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, bodySites));

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ length, width, handrail, plate, landing, railOffset, railDiameter, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [
    { terms: { length: 1 }, minimum: pitch, reason: "A pallet lies level between the two combs." },
    { terms: { handrail: 1 }, minimum: skirt.above, open: "minimum", reason: "The handrail runs above the deck beside the pallets." },
  ];

  return AutoMovieArchetypePart.assemble({
    base: "truss",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "movingWalkway",
      units: MOVING_WALKWAY_UNITS,
      bands: MOVING_WALKWAY_BANDS,
      fixed: numeric,
      constraints,
      limits: { mass: AutoMovieArchetypeDraw.limitPositive("kg", "Installed moving walkway mass.") },
    }),
    uses,
    joins,
    controls: { run: { channel: "run" } },
    ports: {
      base: AutoMovieArchetypePart.ref("truss", "base"),
      entryLanding: AutoMovieArchetypePart.ref("truss", "entrySite"),
      exitLanding: AutoMovieArchetypePart.ref("truss", "exitSite"),
      band: AutoMovieArchetypePart.ref("truss", "bandSite"),
      leftHandrail: AutoMovieArchetypePart.ref("truss", "leftHandrail"),
      rightHandrail: AutoMovieArchetypePart.ref("truss", "rightHandrail"),
    },
    sites: {
      entryLanding: AutoMovieArchetypePart.ref("truss", "entryLanding"),
      exitLanding: AutoMovieArchetypePart.ref("truss", "exitLanding"),
      band: AutoMovieArchetypePart.ref("truss", "band"),
      leftHandrail: AutoMovieArchetypePart.ref("truss", "leftHandrail"),
      rightHandrail: AutoMovieArchetypePart.ref("truss", "rightHandrail"),
    },
    rig: {
      channels: [AutoMovieArchetypeCoupling.channel({ id: "run", unit: "m", range: null, rest: 0 })],
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({ id: "sides", across: "x", pairs: [["leftHandrail", "rightHandrail"]] }),
      ],
    },
    totalKg: mass,
  });
}
