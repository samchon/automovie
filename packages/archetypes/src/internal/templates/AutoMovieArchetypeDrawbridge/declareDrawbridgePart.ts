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
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeDrawbridge } from "../../../templates/architecture/AutoMovieArchetypeDrawbridge";
import { DRAWBRIDGE_CONSTANTS } from "./DRAWBRIDGE_CONSTANTS";
const { DRAWBRIDGE_BUILD, DRAWBRIDGE_COLORS, DRAWBRIDGE_REFERENCE, DRAWBRIDGE_UNITS } = DRAWBRIDGE_CONSTANTS;

type DrawDim = AutoMovieArchetypeDrawbridge.Dimension | "planks";
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const OAK_DENSITY = 750;
const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const SILL_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.05 });
const PIN_DRAWING = AutoMovieArchetypeFinish.turned({ meridian: [[0.92, 0], [1, 0.06], [1, 0.94], [0.92, 1]] });
const PLANK_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.06 });

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function oakLeaf(shape: Shape, color: string, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape, material: "wood", color, weight: { type: "density", kgPerM3: OAK_DENSITY } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a timber drawbridge with cross planks hinged about a round heel timber. */
export function declareDrawbridgePart(params: AutoMovieArchetypeDrawbridge.IPartParams = {}): IAutoMoviePartAssembly {
  const b = DRAWBRIDGE_BUILD;
  const r = DRAWBRIDGE_REFERENCE;
  const build = {
    planks: params.build?.planks ?? b.planks,
    joint: params.build?.joint ?? b.joint,
    sill: { ...b.sill, ...params.build?.sill },
    rest: { ...b.rest, ...params.build?.rest },
  };
  const colors = { ...DRAWBRIDGE_COLORS, ...params.colors };

  const length: M = params.length ?? r.length;
  const width: M = params.width ?? r.width;
  const plank: M = params.plank ?? r.plank;
  const beam: M = params.beam ?? r.beam;
  const beamDepth: M = params.beamDepth ?? beam;
  const joint: M = params.joint ?? build.joint;
  const pin: M = params.pin ?? r.pin;
  const raise: M = params.raise ?? r.raise;
  const planks = build.planks;

  const radius: M = mul([0.5, pin]);
  const run: M = diff(length, pin);
  const side: M = mul([0.5, diff(width, beam)]);
  const plankDepth: M = diff(AutoMovieArchetypeMeasure.ratio(run, planks), joint);
  const beamCenterY: M = mul([-1, sum([plank, mul([0.5, beamDepth])])]);
  const beamCenterZ: M = sum([pin, mul([0.5, run])]);
  const under: M = mul([-1, sum([plank, beamDepth])]);
  const sillH: M = build.sill.height ?? 0.4;
  const sillD: M = build.sill.depth ?? 0.3;
  const restH: M = build.rest.height ?? 0.2;
  const restD: M = build.rest.depth ?? 0.25;

  const toLeaf = (x: M, y: M, z: M): P => [x, sum([y, radius]), diff(z, radius)];
  const topSite = AutoMovieArchetypeContact.pad({ width, depth: length, frame: place(toLeaf(0, 0, mul([0.5, length])), [0, 1, 0], [1, 0, 0]) });
  const toeSite = AutoMovieArchetypeContact.point({ frame: place(toLeaf(0, 0, length), [0, 1, 0], [1, 0, 0]) });
  const leftCornerSite = AutoMovieArchetypeContact.point({ frame: place(toLeaf(side, 0, length), [0, 1, 0], [1, 0, 0]) });
  const rightCornerSite = AutoMovieArchetypeContact.point({ frame: place(toLeaf(mul([-1, side]), 0, length), [0, 1, 0], [1, 0, 0]) });

  const leafFramePorts: Record<string, IAutoMoviePartPort> = {
    hinge: { frame: place([0, 0, 0], [-1, 0, 0], [0, 0, 1]), accepts: "base" },
    pin: { frame: place([0, 0, 0], [1, 0, 0], [0, 1, 0]), accepts: "support" },
    leftBeam: { frame: place(toLeaf(side, beamCenterY, beamCenterZ)), accepts: "support" },
    middleBeam: { frame: place(toLeaf(0, beamCenterY, beamCenterZ)), accepts: "support" },
    rightBeam: { frame: place(toLeaf(mul([-1, side]), beamCenterY, beamCenterZ)), accepts: "support" },
    planks: { frame: place(toLeaf(0, mul([-0.5, plank]), pin)), accepts: "support" },
    top: { frame: topSite.frame, accepts: "support" },
    toe: { frame: toeSite.frame, accepts: "support" },
    leftCorner: { frame: leftCornerSite.frame, accepts: "support" },
    rightCorner: { frame: rightCornerSite.frame, accepts: "support" },
  };
  const plankLeaf = oakLeaf({ type: "box", width, height: plank, depth: plankDepth }, colors.planks, PLANK_DRAWING);
  const leafUses: Record<string, IAutoMoviePartUse> = {
    mount: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(leafFramePorts, {
        hinge: AutoMovieArchetypeContact.point({ frame: leafFramePorts.hinge!.frame }),
        top: topSite,
        toe: toeSite,
        leftCorner: leftCornerSite,
        rightCorner: rightCornerSite,
      }),
    ),
    pin: AutoMovieArchetypePart.use(oakLeaf({ type: "cylinder", radius, height: width }, colors.pin, PIN_DRAWING)),
    leftBeam: AutoMovieArchetypePart.use(oakLeaf({ type: "box", width: beam, height: beamDepth, depth: run }, colors.beams, SILL_DRAWING)),
    middleBeam: AutoMovieArchetypePart.use(oakLeaf({ type: "box", width: beam, height: beamDepth, depth: run }, colors.beams, SILL_DRAWING)),
    rightBeam: AutoMovieArchetypePart.use(oakLeaf({ type: "box", width: beam, height: beamDepth, depth: run }, colors.beams, SILL_DRAWING)),
    planks: AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
      base: "start",
      uses: {
        start: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          origin: { frame: place([0, 0, 0]), accepts: "base" },
        })),
        plank: AutoMovieArchetypePart.course(AutoMovieArchetypePart.use(plankLeaf), {
          shape: { type: "line", along: "z", align: "min", length: run, space: "around" },
          count: planks,
          least: 1,
          first: 1,
        }),
      },
      joins: {},
      ports: { origin: AutoMovieArchetypePart.ref("start", "origin") },
    })),
  };
  const leafJoins: Record<string, IAutoMoviePartFixed> = {
    pin: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "pin"), AutoMovieArchetypePart.ref("pin", "origin")),
    leftBeam: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "leftBeam"), AutoMovieArchetypePart.ref("leftBeam", "origin")),
    middleBeam: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "middleBeam"), AutoMovieArchetypePart.ref("middleBeam", "origin")),
    rightBeam: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "rightBeam"), AutoMovieArchetypePart.ref("rightBeam", "origin")),
    planks: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "planks"), AutoMovieArchetypePart.ref("planks", "origin")),
  };
  const leafAssembly = AutoMovieArchetypePart.assemble({
    base: "mount",
    uses: leafUses,
    joins: leafJoins,
    ports: {
      hinge: AutoMovieArchetypePart.ref("mount", "hinge"),
      top: AutoMovieArchetypePart.ref("mount", "top"),
      toe: AutoMovieArchetypePart.ref("mount", "toe"),
      leftCorner: AutoMovieArchetypePart.ref("mount", "leftCorner"),
      rightCorner: AutoMovieArchetypePart.ref("mount", "rightCorner"),
    },
    sites: {
      hinge: AutoMovieArchetypePart.ref("mount", "hinge"),
      top: AutoMovieArchetypePart.ref("mount", "top"),
      toe: AutoMovieArchetypePart.ref("mount", "toe"),
      leftCorner: AutoMovieArchetypePart.ref("mount", "leftCorner"),
      rightCorner: AutoMovieArchetypePart.ref("mount", "rightCorner"),
    },
  });

  const heelSite = AutoMovieArchetypeContact.point({ frame: place([0, 0, 0], [0, 1, 0], [1, 0, 0]) });
  const numeric: Record<string, number> = { planks };
  for (const [k, v] of Object.entries({ length, width, plank, beam, beamDepth, joint, pin, raise })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const constraints: readonly IAutoMovieModelConstraint<DrawDim>[] = [
    { terms: { length: 1, pin: -1 }, minimum: 0, open: "minimum", reason: "The deck runs past the heel pin." },
    { terms: { length: 1, pin: -1, joint: -planks }, minimum: 0, open: "minimum", reason: "The plank gap leaves room for each plank." },
    { terms: { width: 1, beam: -3 }, minimum: 0, open: "minimum", reason: "Three beams stand beneath the planks." },
  ];

  return AutoMovieArchetypePart.assemble({
    base: "sills",
    draw: AutoMovieArchetypeDraw.draw<DrawDim>({
      family: "drawbridge",
      units: { ...DRAWBRIDGE_UNITS, planks: "" },
      fixed: numeric,
      limits: {
        planks: AutoMovieArchetypeDraw.limitCount(1, "Planks carry who crosses the bridge."),
        joint: { unit: "m", minimum: 0, maximum: null, source: "The planks must not overlap." },
        length: AutoMovieArchetypeDraw.limitPositive("m", "The drawbridge has a positive length."),
        width: AutoMovieArchetypeDraw.limitPositive("m", "The drawbridge has a positive width."),
        plank: AutoMovieArchetypeDraw.limitPositive("m", "Planks have a positive thickness."),
        beam: AutoMovieArchetypeDraw.limitPositive("m", "Beams have a positive width."),
        beamDepth: AutoMovieArchetypeDraw.limitPositive("m", "Beams have a positive depth."),
        pin: AutoMovieArchetypeDraw.limitPositive("m", "The heel pin has a positive diameter."),
        raise: AutoMovieArchetypeDraw.limitAngle(0, 90, "The leaf raises up to upright."),
      },
      constraints,
    }),
    uses: {
      sills: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: place([0, 0, 0]), accepts: "both" },
            sill: { frame: place([0, mul([-0.5, sillH]), mul([-0.5, sillD])]), accepts: "support" },
            rest: { frame: place([0, diff(under, mul([0.5, restH])), diff(length, mul([0.5, restD]))]), accepts: "support" },
            leaf: { frame: place([0, mul([-1, radius]), radius], [-1, 0, 0], [0, 0, 1]), accepts: "support" },
            heel: { frame: heelSite.frame, accepts: "support" },
          },
          { heel: heelSite },
        ),
      ),
      sill: AutoMovieArchetypePart.use(oakLeaf({ type: "box", width, height: sillH, depth: sillD }, colors.sills, SILL_DRAWING)),
      rest: AutoMovieArchetypePart.use(oakLeaf({ type: "box", width, height: restH, depth: restD }, colors.sills, SILL_DRAWING)),
      leaf: AutoMovieArchetypePart.use(leafAssembly),
    },
    joins: {
      sill: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("sills", "sill"), AutoMovieArchetypePart.ref("sill", "origin")),
      rest: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("sills", "rest"), AutoMovieArchetypePart.ref("rest", "origin")),
      leaf: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("sills", "leaf"), AutoMovieArchetypePart.ref("leaf", "hinge"), [0, raise]),
    },
    controls: { leaf: { joint: "leaf" } },
    ports: {
      base: AutoMovieArchetypePart.ref("sills", "base"),
      leaf: AutoMovieArchetypePart.ref("leaf", "hinge"),
      heel: AutoMovieArchetypePart.ref("sills", "heel"),
      top: AutoMovieArchetypePart.ref("leaf", "top"),
      toe: AutoMovieArchetypePart.ref("leaf", "toe"),
      leftCorner: AutoMovieArchetypePart.ref("leaf", "leftCorner"),
      rightCorner: AutoMovieArchetypePart.ref("leaf", "rightCorner"),
    },
    sites: {
      leaf: AutoMovieArchetypePart.ref("leaf", "hinge"),
      heel: AutoMovieArchetypePart.ref("sills", "heel"),
      top: AutoMovieArchetypePart.ref("leaf", "top"),
      toe: AutoMovieArchetypePart.ref("leaf", "toe"),
      leftCorner: AutoMovieArchetypePart.ref("leaf", "leftCorner"),
      rightCorner: AutoMovieArchetypePart.ref("leaf", "rightCorner"),
    },
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [["leftCorner", "rightCorner"]],
        }),
      ],
    },
  });
}
