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
import type { AutoMovieArchetypeOverheadBin } from "../../../templates/architecture/AutoMovieArchetypeOverheadBin";
import { OVERHEAD_BIN_CONSTANTS } from "./OVERHEAD_BIN_CONSTANTS";
const { OVERHEAD_BIN_BUILD, OVERHEAD_BIN_COLORS, OVERHEAD_BIN_REFERENCE, OVERHEAD_BIN_UNITS } = OVERHEAD_BIN_CONSTANTS;

type Dimension = AutoMovieArchetypeOverheadBin.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const ratio = AutoMovieArchetypeMeasure.ratio;
const asin = AutoMovieArchetypeMeasure.asin;
const PANEL_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.04 });

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function polyLeaf(w: M, h: M, d: M, color: string, share: number, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape: { type: "box", width: w, height: h, depth: d }, material: "polycarbonate", color, weight: { type: "allocated", share } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare an overhead luggage bin opening toward `+Z`, with latched bulging door. */
export function declareOverheadBinPart(params: AutoMovieArchetypeOverheadBin.IPartParams = {}): IAutoMoviePartAssembly {
  const r = OVERHEAD_BIN_REFERENCE;
  const release = params.build?.release ?? OVERHEAD_BIN_BUILD.release;
  const colors = { ...OVERHEAD_BIN_COLORS, ...params.colors };

  const width: M = params.width ?? r.width;
  const height: M = params.height ?? r.height;
  const depth: M = params.depth ?? r.depth;
  const wall: M = params.wall ?? r.wall;
  const bulge: M = params.bulge ?? r.bulge;
  const mountHeight: M = params.mountHeight ?? r.mountHeight;
  const latchWidth: M = params.latchWidth ?? r.latchWidth;
  const latchHeight: M = params.latchHeight ?? r.latchHeight;
  const latchDepth: M = params.latchDepth ?? r.latchDepth;
  const latchTravel: M = params.latchTravel ?? r.latchTravel;
  const doorTravel: M = params.doorTravel ?? r.doorTravel;
  const mass: M = params.mass ?? r.mass;

  const halfW: M = mul([0.5, width]);
  const front: M = mul([0.5, depth]);
  const lip: M = diff(front, wall);
  const halfH: M = mul([0.5, height]);
  const top: M = sum([mountHeight, height]);
  const midY: M = sum([mountHeight, halfH]);
  const floorY: M = sum([mountHeight, wall]);
  const innerW: M = diff(width, mul([2, wall]));
  const radius: M = mul([0.5, sum([bulge, ratio(mul([halfH, halfH]), bulge)])]);
  const sunk: M = diff(radius, bulge);
  const spread: M = asin(ratio(halfH, radius));
  const innerR: M = diff(radius, wall);
  const faceZ: M = sum([front, bulge]);

  const mouthSite = AutoMovieArchetypeContact.opening({
    width: innerW,
    height: diff(height, mul([2, wall])),
    depth: wall,
    frame: place([0, floorY, lip], [0, 1, 0], [-1, 0, 0]),
  });
  const insideSite = AutoMovieArchetypeContact.pad({
    width: innerW,
    depth: diff(depth, mul([2, wall])),
    frame: place([0, floorY, 0], [0, 1, 0], [1, 0, 0]),
  });
  const cheekShape = {
    type: "extrusion" as const,
    outer: [{ center: { x: 0, y: 0 }, radii: { x: innerR, y: innerR }, from: mul([-1, spread]), to: spread }],
    depth: wall,
  };
  const latchFaceSite = AutoMovieArchetypeContact.pad({
    width: latchWidth,
    depth: latchHeight,
    frame: place([0, 0, sum([mul([0.5, latchDepth]), mul([0.25, wall])])], [0, 0, 1], [1, 0, 0]),
  });
  const latchLeaf = AutoMovieArchetypePart.leaf({
    element: { shape: { type: "box", width: latchWidth, height: latchHeight, depth: sum([latchDepth, mul([0.5, wall])]) }, material: "abs", color: colors.latch, weight: { type: "allocated", share: 0.05 } },
    ports: {
      press: { frame: place([0, 0, sum([mul([0.5, latchDepth]), mul([0.25, wall])])], [0, 0, -1], [1, 0, 0]), accepts: "base" },
      latchFace: { frame: latchFaceSite.frame, accepts: "support" },
    },
    sites: { latchFace: latchFaceSite },
    drawing: PANEL_DRAWING,
  });

  const doorAssembly = AutoMovieArchetypePart.assemble({
    base: "mount",
    uses: {
      mount: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          hinge: { frame: place([0, 0, 0], [-1, 0, 0], [0, 0, 1]), accepts: "base" },
          shell: { frame: place([mul([-1, halfW]), mul([-1, halfH]), mul([-1, sunk])], [1, 0, 0], [0, -1, 0]), accepts: "support" },
          cheekLeft: { frame: place([mul([0.5, diff(width, wall)]), mul([-1, halfH]), mul([-1, sunk])], [0, 1, 0], [0, 0, 1]), accepts: "support" },
          cheekRight: { frame: place([mul([-0.5, diff(width, wall)]), mul([-1, halfH]), mul([-1, sunk])], [0, 1, 0], [0, 0, 1]), accepts: "support" },
          latch: { frame: place([0, mul([-1, halfH]), sum([bulge, latchDepth])], [0, 0, -1], [1, 0, 0]), accepts: "support" },
        }),
      ),
      shell: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: {
              type: "tube",
              arc: { from: diff(90, spread), to: sum([90, spread]) },
              stations: [{ y: 0, outer: radius, inner: innerR }, { y: width, outer: radius, inner: innerR }],
            },
            material: "polycarbonate",
            color: colors.door,
            weight: { type: "allocated", share: 3 },
          },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        }),
      ),
      cheekLeft: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: cheekShape, material: "polycarbonate", color: colors.door, weight: { type: "allocated", share: 0.1 } },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        }),
      ),
      cheekRight: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: cheekShape, material: "polycarbonate", color: colors.door, weight: { type: "allocated", share: 0.1 } },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        }),
      ),
      latch: AutoMovieArchetypePart.use(latchLeaf),
    },
    joins: {
      shell: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "shell"), AutoMovieArchetypePart.ref("shell", "origin")),
      cheekLeft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "cheekLeft"), AutoMovieArchetypePart.ref("cheekLeft", "origin")),
      cheekRight: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "cheekRight"), AutoMovieArchetypePart.ref("cheekRight", "origin")),
      latch: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("mount", "latch"), AutoMovieArchetypePart.ref("latch", "press"), [0, latchTravel]),
    },
    controls: { latch: { joint: "latch" } },
    ports: { hinge: AutoMovieArchetypePart.ref("mount", "hinge"), latchFace: AutoMovieArchetypePart.ref("latch", "latchFace") },
    sites: { latchFace: AutoMovieArchetypePart.ref("latch", "latchFace") },
  });

  const bodyUses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(
        {
          base: { frame: place([0, 0, 0]), accepts: "both" },
          floor: { frame: place([0, sum([mountHeight, mul([0.5, wall])]), mul([-0.5, wall])]), accepts: "support" },
          roof: { frame: place([0, diff(top, mul([0.5, wall])), mul([-0.5, wall])]), accepts: "support" },
          back: { frame: place([0, midY, sum([mul([-1, front]), mul([0.5, wall])])]), accepts: "support" },
          left: { frame: place([diff(halfW, mul([0.5, wall])), midY, 0]), accepts: "support" },
          right: { frame: place([sum([mul([-1, halfW]), mul([0.5, wall])]), midY, 0]), accepts: "support" },
          doorHinge: { frame: place([0, top, front], [-1, 0, 0], [0, 0, 1]), accepts: "support" },
          mouth: { frame: mouthSite.frame, accepts: "support" },
          inside: { frame: insideSite.frame, accepts: "support" },
        },
        { mouth: mouthSite, inside: insideSite },
      ),
    ),
    floor: AutoMovieArchetypePart.use(polyLeaf(width, wall, diff(depth, wall), colors.body, 1.6, PANEL_DRAWING)),
    roof: AutoMovieArchetypePart.use(polyLeaf(width, wall, diff(depth, wall), colors.body, 1.6, PANEL_DRAWING)),
    back: AutoMovieArchetypePart.use(polyLeaf(width, diff(height, mul([2, wall])), wall, colors.body, 1.2, PANEL_DRAWING)),
    left: AutoMovieArchetypePart.use(polyLeaf(wall, diff(height, mul([2, wall])), diff(depth, mul([2, wall])), colors.body, 0.6, PANEL_DRAWING)),
    right: AutoMovieArchetypePart.use(polyLeaf(wall, diff(height, mul([2, wall])), diff(depth, mul([2, wall])), colors.body, 0.6, PANEL_DRAWING)),
    doorHinge: AutoMovieArchetypePart.use(doorAssembly),
  };
  const joins: Record<string, IAutoMoviePartFixed | ReturnType<typeof AutoMovieArchetypePart.hinge>> = {
    floor: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "floor"), AutoMovieArchetypePart.ref("floor", "origin")),
    roof: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "roof"), AutoMovieArchetypePart.ref("roof", "origin")),
    back: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "back"), AutoMovieArchetypePart.ref("back", "origin")),
    left: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "left"), AutoMovieArchetypePart.ref("left", "origin")),
    right: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "right"), AutoMovieArchetypePart.ref("right", "origin")),
    doorHinge: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "doorHinge"), AutoMovieArchetypePart.ref("doorHinge", "hinge"), [0, doorTravel]),
  };
  void faceZ;

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ width, height, depth, wall, bulge, mountHeight, latchWidth, latchHeight, latchDepth, latchTravel, doorTravel, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }
  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "overheadBin",
      units: OVERHEAD_BIN_UNITS,
      fixed: numeric,
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive("m", "Overhead bin width."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "Overhead bin height."),
        depth: AutoMovieArchetypeDraw.limitPositive("m", "Overhead bin depth."),
        wall: AutoMovieArchetypeDraw.limitPositive("m", "Overhead bin wall thickness."),
        bulge: AutoMovieArchetypeDraw.limitPositive("m", "Door bulge."),
        doorTravel: AutoMovieArchetypeDraw.limitAngle(0, 180, "Door hinge travel."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Overhead bin mass."),
      },
    }),
    uses: bodyUses,
    joins,
    controls: {
      doorHinge: { joint: "doorHinge" },
      latch: AutoMovieArchetypePart.ref("doorHinge", "latch"),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      inside: AutoMovieArchetypePart.ref("body", "inside"),
      latchFace: AutoMovieArchetypePart.ref("doorHinge", "latchFace"),
    },
    sites: {
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      inside: AutoMovieArchetypePart.ref("body", "inside"),
      latchFace: AutoMovieArchetypePart.ref("doorHinge", "latchFace"),
    },
    rig: {
      couplings: [
        AutoMovieArchetypeCoupling.hold({
          id: "doorHingeCatch",
          held: "doorHinge",
          while: [{ by: "latch", from: 0, to: mul([release, latchTravel]) }],
        }),
      ],
    },
    totalKg: mass,
  });
}
