import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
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
import type { AutoMovieArchetypeGate } from "../../../templates/architecture/AutoMovieArchetypeGate";
import { GATE_CONSTANTS } from "./GATE_CONSTANTS";
const { GATE_BANDS, GATE_BUILD, GATE_COLORS, GATE_REFERENCE, GATE_UNITS } = GATE_CONSTANTS;

type Dimension = AutoMovieArchetypeGate.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const SHEET_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.04 });
const BAR_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.9, 0],
    [1, 0.04],
    [1, 0.96],
    [0.9, 1],
  ],
});

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function solidLeaf(
  shape: Shape,
  material: string,
  color: string,
  share: number,
  options: {
    readonly opacity?: number;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
    readonly extraPorts?: Readonly<Record<string, IAutoMoviePartPort>>;
    readonly sites?: Readonly<Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>>>;
  } = {},
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape,
      material,
      color,
      ...(options.opacity === undefined ? {} : { opacity: options.opacity }),
      weight: { type: "allocated", share },
    },
    ports: {
      origin: { frame: place([0, 0, 0]), accepts: "base" },
      ...options.extraPorts,
    },
    ...(options.sites === undefined ? {} : { sites: options.sites }),
    ...(options.drawing === undefined ? {} : { drawing: options.drawing }),
  });
}

function turnstileAssembly(
  params: AutoMovieArchetypeGate.IPartParams,
  colors: Record<AutoMovieArchetypeGate.Colored, string>,
): IAutoMoviePartAssembly {
  const hub = { ...GATE_BUILD.hub, ...params.build?.hub };
  const passage: M = params.passage ?? 0.508;
  const width: M = params.width ?? 0.178;
  const height: M = params.height ?? 0.965;
  const length: M = params.length ?? 0.686;
  const barrier: M = params.barrier ?? 0.838;
  const reach: M = params.reach ?? 0.416;
  const arm: M = params.arm ?? 0.032;
  const mass: M = params.mass ?? GATE_REFERENCE.turnstile.mass;

  const cabX: M = mul([-0.5, sum([passage, width])]);
  const hubX: M = sum([cabX, mul([0.5, width]), hub.reach]);
  const armRadius: M = mul([0.5, arm]);
  const halfReach: M = mul([0.5, reach]);
  const hubHead: M = mul([2, hub.radius]);

  const passageSite = AutoMovieArchetypeContact.way({
    width: passage,
    depth: length,
    height: barrier,
    frame: place([0, 0, 0], [0, 1, 0], [1, 0, 0]),
  });
  const topSite = AutoMovieArchetypeContact.top({
    width,
    depth: length,
    frame: place([cabX, height, 0], [0, 1, 0], [1, 0, 0]),
  });
  const armBarSite = AutoMovieArchetypeContact.grip({
    length: halfReach,
    radius: armRadius,
    frame: place([mul([0.75, reach]), 0, 0], [1, 0, 0], [0, 0, 1]),
  });

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    cabinet: { frame: place([cabX, mul([0.5, height]), 0]), accepts: "support" },
    barrierArm: { frame: place([hubX, barrier, 0], [0.7071067811865476, -0.7071067811865476, 0], [0, 0, 1]), accepts: "support" },
    passage: { frame: passageSite.frame, accepts: "support" },
    top: { frame: topSite.frame, accepts: "support" },
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(framePorts, {
        passage: passageSite,
        top: topSite,
      }),
    ),
    cabinet: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width, height, depth: length }, "stainlessSteel", colors.cabinet, 8, { drawing: SHEET_DRAWING })),
    hub: AutoMovieArchetypePart.use(
      solidLeaf(
        { type: "tube", stations: [{ y: mul([-0.5, hubHead]), outer: hub.radius }, { y: mul([0.5, hubHead]), outer: hub.radius }] },
        "stainlessSteel",
        colors.metal,
        1.5,
        {
          drawing: BAR_DRAWING,
          extraPorts: {
            arm0: { frame: place([0, 0, 0], [1, 0, 0], [0, 0, 1]), accepts: "support" },
            arm1: { frame: place([0, 0, 0], [-0.5, 0, 0.8660254037844386], [0, 1, 0]), accepts: "support" },
            arm2: { frame: place([0, 0, 0], [-0.5, 0, -0.8660254037844386], [0, 1, 0]), accepts: "support" },
            armBar: { frame: armBarSite.frame, accepts: "support" },
          },
          sites: { armBar: armBarSite },
        },
      ),
    ),
    arm0: AutoMovieArchetypePart.use(solidLeaf({ type: "tube", stations: [{ y: 0, outer: armRadius }, { y: reach, outer: armRadius }] }, "stainlessSteel", colors.metal, 0.5, { drawing: BAR_DRAWING })),
    arm1: AutoMovieArchetypePart.use(solidLeaf({ type: "tube", stations: [{ y: 0, outer: armRadius }, { y: reach, outer: armRadius }] }, "stainlessSteel", colors.metal, 0.5, { drawing: BAR_DRAWING })),
    arm2: AutoMovieArchetypePart.use(solidLeaf({ type: "tube", stations: [{ y: 0, outer: armRadius }, { y: reach, outer: armRadius }] }, "stainlessSteel", colors.metal, 0.5, { drawing: BAR_DRAWING })),
  };

  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    cabinet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "cabinet"), AutoMovieArchetypePart.ref("cabinet", "origin")),
    barrierArm: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "barrierArm"), AutoMovieArchetypePart.ref("hub", "origin"), [0, hub.turn]),
    arm0: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hub", "arm0"), AutoMovieArchetypePart.ref("arm0", "origin")),
    arm1: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hub", "arm1"), AutoMovieArchetypePart.ref("arm1", "origin")),
    arm2: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hub", "arm2"), AutoMovieArchetypePart.ref("arm2", "origin")),
  };

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ passage, width, height, length, barrier, reach, arm, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }

  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "gate",
      units: GATE_UNITS,
      bands: GATE_BANDS.turnstile,
      fixed: numeric,
      limits: {
        passage: AutoMovieArchetypeDraw.limitPositive("m", "Turnstile nominal lane span."),
        width: AutoMovieArchetypeDraw.limitPositive("m", "Turnstile cabinet width."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "Turnstile cabinet height."),
        length: AutoMovieArchetypeDraw.limitPositive("m", "Turnstile cabinet length."),
        barrier: AutoMovieArchetypeDraw.limitPositive("m", "Turnstile barrier arm height."),
        reach: AutoMovieArchetypeDraw.limitPositive("m", "Turnstile arm reach."),
        arm: AutoMovieArchetypeDraw.limitPositive("m", "Turnstile arm diameter."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Turnstile mass."),
      },
    }),
    uses,
    joins,
    controls: {
      barrierArm: { joint: "barrierArm" },
      release: { channel: "release" },
    },
    rig: {
      channels: [AutoMovieArchetypeCoupling.release("release")],
      couplings: [
        AutoMovieArchetypeCoupling.pawl({
          id: "turnstileCatch",
          turned: "barrierArm",
          range: { least: 0, most: hub.turn },
          toward: "greater",
          tooth: 120,
          while: [{ by: "release", from: 0, to: 0 }],
        }),
      ],
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      passage: AutoMovieArchetypePart.ref("body", "passage"),
      top: AutoMovieArchetypePart.ref("body", "top"),
      barrierArm: AutoMovieArchetypePart.ref("body", "barrierArm"),
      armBar: AutoMovieArchetypePart.ref("hub", "armBar"),
    },
    sites: {
      passage: AutoMovieArchetypePart.ref("body", "passage"),
      top: AutoMovieArchetypePart.ref("body", "top"),
      armBar: AutoMovieArchetypePart.ref("hub", "armBar"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}

function speedGateAssembly(
  params: AutoMovieArchetypeGate.IPartParams,
  colors: Record<AutoMovieArchetypeGate.Colored, string>,
): IAutoMoviePartAssembly {
  const wingBuild = { ...GATE_BUILD.wing, ...params.build?.wing };
  const passage: M = params.passage ?? 0.615;
  const width: M = params.width ?? 0.106;
  const height: M = params.height ?? 1.035;
  const length: M = params.length ?? 1.776;
  const barrier: M = params.barrier ?? 0.94;
  const wingT: M = params.wing ?? GATE_REFERENCE.speedGate.wing;
  const mass: M = params.mass ?? GATE_REFERENCE.speedGate.mass;

  const cabX: M = mul([0.5, sum([passage, width])]);
  const innerEdge: M = mul([0.5, passage]);
  const postRadius: M = mul([0.5, wingBuild.post]);
  const leafSpan: M = diff(mul([0.5, passage]), mul([0.5, wingBuild.gap]));
  const leafHeight: M = diff(barrier, wingBuild.foot);
  const leafY: M = sum([wingBuild.foot, mul([0.5, leafHeight])]);

  const passageSite = AutoMovieArchetypeContact.way({
    width: passage,
    depth: length,
    height: barrier,
    frame: place([0, 0, 0], [0, 1, 0], [1, 0, 0]),
  });
  const topSite = AutoMovieArchetypeContact.top({
    width,
    depth: length,
    frame: place([mul([-1, cabX]), height, 0], [0, 1, 0], [1, 0, 0]),
  });

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    leftCabinet: { frame: place([cabX, mul([0.5, height]), 0]), accepts: "support" },
    rightCabinet: { frame: place([mul([-1, cabX]), mul([0.5, height]), 0]), accepts: "support" },
    leftWing: { frame: place([innerEdge, leafY, 0], [0, 1, 0], [1, 0, 0]), accepts: "support" },
    rightWing: { frame: place([mul([-1, innerEdge]), leafY, 0], [0, 1, 0], [1, 0, 0]), accepts: "support" },
    passage: { frame: passageSite.frame, accepts: "support" },
    top: { frame: topSite.frame, accepts: "support" },
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, { passage: passageSite, top: topSite })),
    leftCabinet: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width, height, depth: length }, "stainlessSteel", colors.cabinet, 5, { drawing: SHEET_DRAWING })),
    rightCabinet: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width, height, depth: length }, "stainlessSteel", colors.cabinet, 5, { drawing: SHEET_DRAWING })),
    leftPost: AutoMovieArchetypePart.use(
      solidLeaf(
        { type: "tube", stations: [{ y: mul([-0.5, leafHeight]), outer: postRadius }, { y: mul([0.5, leafHeight]), outer: postRadius }] },
        "stainlessSteel",
        colors.metal,
        0.5,
        { drawing: BAR_DRAWING, extraPorts: { panel: { frame: place([mul([-0.5, leafSpan]), 0, 0]), accepts: "support" } } },
      ),
    ),
    rightPost: AutoMovieArchetypePart.use(
      solidLeaf(
        { type: "tube", stations: [{ y: mul([-0.5, leafHeight]), outer: postRadius }, { y: mul([0.5, leafHeight]), outer: postRadius }] },
        "stainlessSteel",
        colors.metal,
        0.5,
        { drawing: BAR_DRAWING, extraPorts: { panel: { frame: place([mul([0.5, leafSpan]), 0, 0]), accepts: "support" } } },
      ),
    ),
    leftWingLeaf: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: leafSpan, height: leafHeight, depth: wingT }, "glass", colors.wing, 1, { opacity: 0.35, drawing: SHEET_DRAWING })),
    rightWingLeaf: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: leafSpan, height: leafHeight, depth: wingT }, "glass", colors.wing, 1, { opacity: 0.35, drawing: SHEET_DRAWING })),
  };

  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    leftCabinet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "leftCabinet"), AutoMovieArchetypePart.ref("leftCabinet", "origin")),
    rightCabinet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "rightCabinet"), AutoMovieArchetypePart.ref("rightCabinet", "origin")),
    leftWing: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "leftWing"), AutoMovieArchetypePart.ref("leftPost", "origin"), [mul([-1, wingBuild.swing]), wingBuild.swing]),
    rightWing: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "rightWing"), AutoMovieArchetypePart.ref("rightPost", "origin"), [mul([-1, wingBuild.swing]), wingBuild.swing]),
    leftWingLeaf: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("leftPost", "panel"), AutoMovieArchetypePart.ref("leftWingLeaf", "origin")),
    rightWingLeaf: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rightPost", "panel"), AutoMovieArchetypePart.ref("rightWingLeaf", "origin")),
  };

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ passage, width, height, length, barrier, wing: wingT, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }

  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "gate",
      units: GATE_UNITS,
      bands: GATE_BANDS.speedGate,
      fixed: numeric,
      limits: {
        passage: AutoMovieArchetypeDraw.limitPositive("m", "Speed gate nominal lane span."),
        width: AutoMovieArchetypeDraw.limitPositive("m", "Speed gate cabinet width."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "Speed gate cabinet height."),
        length: AutoMovieArchetypeDraw.limitPositive("m", "Speed gate cabinet length."),
        barrier: AutoMovieArchetypeDraw.limitPositive("m", "Speed gate barrier height."),
        wing: AutoMovieArchetypeDraw.limitPositive("m", "Speed gate wing thickness."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Speed gate mass."),
      },
    }),
    uses,
    joins,
    controls: {
      leftWing: { joint: "leftWing" },
      rightWing: { joint: "rightWing" },
      release: { channel: "release" },
    },
    rig: {
      channels: [AutoMovieArchetypeCoupling.release("release")],
      couplings: [
        AutoMovieArchetypeCoupling.hold({ id: "leftWingHold", held: "leftWing", while: [{ by: "release", from: 0, to: 0 }] }),
        AutoMovieArchetypeCoupling.hold({ id: "rightWingHold", held: "rightWing", while: [{ by: "release", from: 0, to: 0 }] }),
      ],
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({ id: "cabinets", across: "x", opposed: ["leftWing"], pairs: [["leftWing", "rightWing"]] }),
      ],
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      passage: AutoMovieArchetypePart.ref("body", "passage"),
      top: AutoMovieArchetypePart.ref("body", "top"),
      leftWing: AutoMovieArchetypePart.ref("body", "leftWing"),
      rightWing: AutoMovieArchetypePart.ref("body", "rightWing"),
    },
    sites: {
      passage: AutoMovieArchetypePart.ref("body", "passage"),
      top: AutoMovieArchetypePart.ref("body", "top"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}

/** Private pure two-layer declaration of a tripod turnstile or a two-cabinet speed gate. */
export function declareGatePart(
  params: AutoMovieArchetypeGate.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind = params.kind ?? "turnstile";
  const colors = { ...GATE_COLORS, ...params.colors };
  return kind === "speedGate"
    ? speedGateAssembly(params, colors)
    : turnstileAssembly(params, colors);
}
