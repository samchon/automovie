import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBand,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBandRoll } from "../../../primitives/physics/AutoMovieArchetypeBandRoll";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import type { AutoMovieArchetypeBin } from "../../../templates/architecture/AutoMovieArchetypeBin";
import { BIN_CONSTANTS } from "./BIN_CONSTANTS";
const { BIN_COLORS, BIN_MODELS, BIN_UNITS } = BIN_CONSTANTS;

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;

const WHEELIE_BUILD = { wall: 0.005, bar: 0.03, wheelWidth: 0.04, lidTravel: 180 } as const;
const DUMPSTER_BUILD = { wall: 0.004, lidThickness: 0.03, lidTravel: 180, pocketWidth: 0.12, pocketHeight: 0.18 } as const;

const LID_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.06 });
const WHEEL_DRAWING = AutoMovieArchetypeFinish.ribbed({
  count: 24,
  pitch: [[0, 0], [0.5, 1], [1, 0]],
  stations: [[0, 0.94, 0.94], [0.15, 0.96, 1], [0.85, 0.96, 1], [1, 0.94, 0.94]],
});
const HANDLE_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.85, 0], [1, 0.08], [1, 0.92], [0.85, 1]],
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
  drawing?: IAutoMoviePartLeaf["drawing"],
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape, material, color, weight: { type: "allocated", share } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a two-wheeled bin with rolling wheel bands or a front-load dumpster with fork pockets. */
export function declareBinPart(params: AutoMovieArchetypeBin.IPartParams = {}): IAutoMoviePartAssembly {
  return (params.kind ?? "wheelieBin") === "dumpster"
    ? declareDumpster(params)
    : declareWheelieBin(params);
}

function declareWheelieBin(params: AutoMovieArchetypeBin.IPartParams): IAutoMoviePartAssembly {
  const usePublished = (params.source ?? "published") === "published";
  const modelKey = params.model === "360L" ? "360L" : "240L";
  const model = BIN_MODELS.wheelieBin[modelKey];
  const colors = { ...BIN_COLORS.wheelieBin, ...params.colors };

  const width: M = params.width ?? model.width;
  const depth: M = params.depth ?? model.depth;
  const height: M = params.height ?? model.height;
  const top: M = params.top ?? model.top;
  const overallDepth: M = params.overallDepth ?? model.overallDepth;
  const handle: M = params.handle ?? model.handle;
  const wheel: M = params.wheel ?? model.wheel;
  const mass: M = params.mass ?? model.mass;
  const wall: M = params.wall ?? WHEELIE_BUILD.wall;
  const bar: M = params.bar ?? WHEELIE_BUILD.bar;
  const axle: M = params.axle ?? mul([0.5, bar]);
  const wheelWidth: M = params.wheelWidth ?? WHEELIE_BUILD.wheelWidth;
  const lidTravel: M = params.lidTravel ?? WHEELIE_BUILD.lidTravel;

  const halfW: M = mul([0.5, width]);
  const front: M = mul([0.5, depth]);
  const back: M = mul([-0.5, depth]);
  const hub: M = mul([0.5, wheel]);
  const recess: M = sum([wheel, wall]);
  const step: M = sum([back, recess]);
  const axleZ: M = sum([back, hub]);
  const thin: M = mul([0.5, bar]);
  const barY: M = diff(height, thin);
  const barZ: M = sum([diff(front, overallDepth), thin]);
  const armLen: M = diff(back, barZ);
  const armMidZ: M = mul([0.5, sum([back, barZ])]);
  const lidH: M = diff(top, height);
  const sideX: M = mul([0.5, diff(width, wall)]);
  const wheelHalf: M = mul([0.5, wheelWidth]);
  const run = [
    { x: back, y: height },
    { x: back, y: recess },
    { x: step, y: recess },
    { x: step, y: 0 },
    { x: front, y: 0 },
    { x: front, y: height },
  ];

  const faceSite = AutoMovieArchetypeContact.pad({ width, depth: height, frame: place([0, mul([0.5, height]), front], [0, 0, 1], [1, 0, 0]) });
  const mouthSite = AutoMovieArchetypeContact.opening({ width: diff(width, mul([2, wall])), height: diff(depth, mul([2, wall])), depth: wall, frame: place([0, height, 0], [0, 0, -1], [1, 0, 0]) });
  const gripSite = AutoMovieArchetypeContact.grip({ length: handle, radius: thin, frame: place([0, barY, barZ], [0, 0, -1], [1, 0, 0]) });
  const bodySites = { face: faceSite, mouth: mouthSite, grip: gripSite };

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    body: { frame: place([0, 0, 0], [0, 1, 0], [0, 0, 1]), accepts: "support" },
    "side-left": { frame: place([sideX, 0, 0], [0, 1, 0], [0, 0, 1]), accepts: "support" },
    "side-right": { frame: place([mul([-1, sideX]), 0, 0], [0, 1, 0], [0, 0, 1]), accepts: "support" },
    axle: { frame: place([0, hub, axleZ], [1, 0, 0], [0, 1, 0]), accepts: "support" },
    handle: { frame: place([0, barY, barZ], [1, 0, 0], [0, 1, 0]), accepts: "support" },
    lid: { frame: place([0, top, back], [-1, 0, 0], [0, 0, 1]), accepts: "support" },
    face: { frame: faceSite.frame, accepts: "support" },
    mouth: { frame: mouthSite.frame, accepts: "support" },
    grip: { frame: gripSite.frame, accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(solidLeaf({ type: "extrusion", outer: run, wall: { thickness: wall, open: true }, depth: diff(width, mul([2, wall])) }, "plastic", colors.body, 4)),
    "side-left": AutoMovieArchetypePart.use(solidLeaf({ type: "extrusion", outer: run, depth: wall }, "plastic", colors.body, 1.5)),
    "side-right": AutoMovieArchetypePart.use(solidLeaf({ type: "extrusion", outer: run, depth: wall }, "plastic", colors.body, 1.5)),
    axle: AutoMovieArchetypePart.use(solidLeaf({ type: "cylinder", radius: mul([0.5, axle]), height: width }, "steel", colors.wheel, 0.4)),
    handle: AutoMovieArchetypePart.use(solidLeaf({ type: "cylinder", radius: thin, height: handle }, "plastic", colors.body, 0.25, HANDLE_DRAWING)),
    lid: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "box", width, height: lidH, depth }, material: "plastic", color: colors.body, weight: { type: "allocated", share: 1.2 } },
        ports: { hinge: { frame: place([0, mul([0.5, lidH]), mul([-0.5, depth])], [-1, 0, 0], [0, 0, 1]), accepts: "base" } },
        drawing: LID_DRAWING,
      }),
    ),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    body: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "body"), AutoMovieArchetypePart.ref("body", "origin")),
    "side-left": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "side-left"), AutoMovieArchetypePart.ref("side-left", "origin")),
    "side-right": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "side-right"), AutoMovieArchetypePart.ref("side-right", "origin")),
    axle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "axle"), AutoMovieArchetypePart.ref("axle", "origin")),
    handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "handle"), AutoMovieArchetypePart.ref("handle", "origin")),
    lid: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "lid"), AutoMovieArchetypePart.ref("lid", "hinge"), [0, lidTravel]),
  };
  const bands: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartBand, string>> = {};

  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const armX: M = mul([sign, diff(mul([0.5, handle]), thin)]);
    const bracketX: M = mul([sign, diff(halfW, sum([wheelWidth, bar]))]);
    const bracketH: M = diff(recess, hub);
    const wheelId = `wheel-${side}`;
    const wheelCenterX: M = mul([sign, diff(halfW, wheelHalf)]);
    framePorts[`bracket-${side}`] = { frame: place([bracketX, sum([hub, mul([0.5, bracketH])]), axleZ]), accepts: "support" };
    framePorts[`arm-${side}`] = { frame: place([armX, barY, armMidZ], [0, 0, 1], [1, 0, 0]), accepts: "support" };
    framePorts[wheelId] = { frame: place([wheelCenterX, hub, axleZ], [1, 0, 0], [0, 0, 1]), accepts: "support" };
    uses[`bracket-${side}`] = AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: bar, height: bracketH, depth: bar }, "plastic", colors.body, 0.1));
    uses[`arm-${side}`] = AutoMovieArchetypePart.use(solidLeaf({ type: "cylinder", radius: thin, height: armLen }, "plastic", colors.body, 0.1));
    uses[wheelId] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "cylinder", radius: hub, height: wheelWidth }, material: "rubber", color: colors.wheel, weight: { type: "allocated", share: 0.8 } },
        ports: { axle: { frame: place([0, 0, 0], [1, 0, 0], [0, 0, 1]), accepts: "base" } },
        drawing: WHEEL_DRAWING,
      }),
    );
    joins[`bracket-${side}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `bracket-${side}`), AutoMovieArchetypePart.ref(`bracket-${side}`, "origin"));
    joins[`arm-${side}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `arm-${side}`), AutoMovieArchetypePart.ref(`arm-${side}`, "origin"));
    joins[wheelId] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", wheelId), AutoMovieArchetypePart.ref(wheelId, "axle"), "endless");
    bands[wheelId] = AutoMovieArchetypeBandRoll.of({
      at: AutoMovieArchetypePart.ref(wheelId, "axle"),
      axis: { joint: wheelId },
      coaxialGap: 0,
      coaxialAngle: 0,
      radius: hub,
      interval: [mul([-1, wheelHalf]), wheelHalf],
      material: "rubber",
    });
  }
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, bodySites));

  const numeric: Record<string, number> = {};
  const bindings: Record<string, M> = {};
  for (const [k, v] of Object.entries({
    width: usePublished || params.width !== undefined ? width : undefined,
    depth: usePublished || params.depth !== undefined ? depth : undefined,
    height: usePublished || params.height !== undefined ? height : undefined,
    top: usePublished || params.top !== undefined ? top : undefined,
    overallDepth: usePublished || params.overallDepth !== undefined ? overallDepth : undefined,
    handle: usePublished || params.handle !== undefined ? handle : undefined,
    wheel: usePublished || params.wheel !== undefined ? wheel : undefined,
    mass: usePublished || params.mass !== undefined ? mass : undefined,
    wall, bar, axle, wheelWidth, lidTravel,
  })) {
    if (typeof v === "number") numeric[k] = v;
    else if (v !== undefined) bindings[k] = v;
  }
  const req = (unit: AutoMovieModelUnit, key: string) =>
    AutoMovieArchetypeDraw.limitRange(unit, 0, null, `The specimen has a ${key}.`, { open: "minimum", required: true as const });

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    bindings,
    draw: AutoMovieArchetypeDraw.draw({
      family: "bin",
      units: BIN_UNITS as Readonly<Record<string, AutoMovieModelUnit>>,
      choices: {
        source: {
          value: usePublished ? "published" : "specimen",
          options: {
            published: {
              choices: {
                model: {
                  value: modelKey,
                  options: Object.fromEntries(Object.entries(BIN_MODELS.wheelieBin).map(([k, figures]) => [k, { figures }])),
                },
              },
            },
            specimen: {
              limits: {
                width: req("m", "width"),
                depth: req("m", "depth"),
                height: req("m", "height"),
                top: req("m", "top"),
                overallDepth: req("m", "overallDepth"),
                handle: req("m", "handle"),
                wheel: req("m", "wheel"),
                mass: req("kg", "mass"),
              },
              ...(params.model !== undefined
                ? { choices: { model: { value: params.model, options: { none: {} } } } }
                : {}),
            },
          },
        },
      },
      fixed: numeric,
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive("m", "Bin width."),
        depth: AutoMovieArchetypeDraw.limitPositive("m", "Bin body depth."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "Bin body height."),
        top: AutoMovieArchetypeDraw.limitPositive("m", "Bin height with lid."),
        overallDepth: AutoMovieArchetypeDraw.limitPositive("m", "Bin overall depth."),
        handle: AutoMovieArchetypeDraw.limitPositive("m", "Bin handle width."),
        wheel: AutoMovieArchetypeDraw.limitPositive("m", "Wheel diameter."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Bin mass."),
        wall: AutoMovieArchetypeDraw.limitPositive("m", "Shell wall thickness."),
        bar: AutoMovieArchetypeDraw.limitPositive("m", "Handle bar diameter."),
        axle: AutoMovieArchetypeDraw.limitPositive("m", "Wheel axle diameter."),
        wheelWidth: AutoMovieArchetypeDraw.limitPositive("m", "Wheel tread width."),
        lidTravel: AutoMovieArchetypeDraw.limitAngle(0, 360, "Lid hinge travel."),
      },
    }),
    uses,
    joins,
    bands,
    controls: {
      lid: { joint: "lid" },
      "wheel-left": { joint: "wheel-left" },
      "wheel-right": { joint: "wheel-right" },
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      face: AutoMovieArchetypePart.ref("frame", "face"),
      mouth: AutoMovieArchetypePart.ref("frame", "mouth"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
    },
    sites: {
      face: AutoMovieArchetypePart.ref("frame", "face"),
      mouth: AutoMovieArchetypePart.ref("frame", "mouth"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
    },
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [["wheel-left", "wheel-right"]],
        }),
      ],
    },
    totalKg: mass,
  });
}

function declareDumpster(params: AutoMovieArchetypeBin.IPartParams): IAutoMoviePartAssembly {
  const usePublished = (params.source ?? "published") === "published";
  const modelKey = params.model === "3yd" ? "3yd" : "2yd";
  const model = BIN_MODELS.dumpster[modelKey];
  const colors = { ...BIN_COLORS.dumpster, ...params.colors };

  const totalWidth: M = params.width ?? model.width;
  const depth: M = params.depth ?? model.depth;
  const height: M = params.height ?? model.height;
  const top: M = params.top ?? model.top;
  const baseDepth: M = params.baseDepth ?? model.baseDepth;
  const mass: M = params.mass ?? model.mass;
  const wall: M = params.wall ?? DUMPSTER_BUILD.wall;
  const lidThickness: M = params.lidThickness ?? DUMPSTER_BUILD.lidThickness;
  const waist: M = params.waist ?? mul([0.5, diff(height, lidThickness)]);
  const pocketWidth: M = params.pocketWidth ?? DUMPSTER_BUILD.pocketWidth;
  const pocketHeight: M = params.pocketHeight ?? DUMPSTER_BUILD.pocketHeight;
  const lidTravel: M = params.lidTravel ?? DUMPSTER_BUILD.lidTravel;

  const lidRise: M = diff(top, height);
  const lidLength: M = AutoMovieArchetypeMeasure.sqrt(sum([mul([depth, depth]), mul([lidRise, lidRise])]));
  const bodyW: M = diff(totalWidth, mul([2, pocketWidth]));
  const frontTop: M = diff(height, lidThickness);
  const backTop: M = diff(top, lidThickness);
  const front: M = mul([0.5, depth]);
  const back: M = mul([-0.5, depth]);
  const foot: M = sum([back, baseDepth]);
  const sideX: M = mul([0.5, diff(bodyW, wall)]);
  const run = [
    { x: back, y: backTop },
    { x: back, y: 0 },
    { x: foot, y: 0 },
    { x: foot, y: waist },
    { x: front, y: waist },
    { x: front, y: frontTop },
  ];
  const lidMidY: M = sum([mul([0.5, sum([backTop, frontTop])]), mul([0.5, lidThickness])]);
  const pocketInnerW: M = diff(pocketWidth, mul([2, wall]));
  const pocketInnerH: M = diff(pocketHeight, mul([2, wall]));
  const pocketCenterX: M = sum([mul([0.5, bodyW]), mul([0.5, pocketWidth])]);
  const pocketCenterY: M = sum([waist, mul([0.5, pocketHeight])]);
  const pocketShape: Shape = {
    type: "extrusion",
    outer: AutoMovieArchetypeOutline.rectangle({ width: pocketWidth, height: pocketHeight }),
    wall: { thickness: wall },
    depth,
  };

  const bodySites = {
    face: AutoMovieArchetypeContact.pad({ width: bodyW, depth: diff(frontTop, waist), frame: place([0, mul([0.5, sum([waist, frontTop])]), front], [0, 0, 1], [1, 0, 0]) }),
    mouth: AutoMovieArchetypeContact.opening({ width: diff(bodyW, mul([2, wall])), height: diff(depth, mul([2, wall])), depth: wall, frame: place([0, frontTop, 0], [0, 0, -1], [1, 0, 0]) }),
    "pocket-left": AutoMovieArchetypeContact.opening({ width: pocketInnerW, height: pocketInnerH, depth, frame: place([pocketCenterX, pocketCenterY, 0]) }),
    "pocket-right": AutoMovieArchetypeContact.opening({ width: pocketInnerW, height: pocketInnerH, depth, frame: place([mul([-1, pocketCenterX]), pocketCenterY, 0]) }),
  };

  const constraints: readonly IAutoMovieModelConstraint<AutoMovieArchetypeBin.Dimension>[] = [
    { terms: { height: 1, lidThickness: -1, waist: -1 }, minimum: 0, open: "minimum", reason: "The body widens under its lid." },
    { terms: { pocketWidth: 1, wall: -2 }, minimum: 0, open: "minimum", reason: "A fork pocket is open between its two sides." },
    { terms: { pocketHeight: 1, wall: -2 }, minimum: 0, open: "minimum", reason: "A fork pocket is open between its top and its bottom." },
  ];
  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({
    width: usePublished || params.width !== undefined ? totalWidth : undefined,
    depth: usePublished || params.depth !== undefined ? depth : undefined,
    height: usePublished || params.height !== undefined ? height : undefined,
    top: usePublished || params.top !== undefined ? top : undefined,
    baseDepth: usePublished || params.baseDepth !== undefined ? baseDepth : undefined,
    mass: usePublished || params.mass !== undefined ? mass : undefined,
    wall, waist, lidThickness, pocketWidth, pocketHeight, lidTravel,
  })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const req = (unit: AutoMovieModelUnit, key: string) =>
    AutoMovieArchetypeDraw.limitRange(unit, 0, null, `The specimen has a ${key}.`, { open: "minimum", required: true as const });

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw({
      family: "bin",
      units: BIN_UNITS as Readonly<Record<string, AutoMovieModelUnit>>,
      choices: {
        source: {
          value: usePublished ? "published" : "specimen",
          options: {
            published: {
              choices: {
                model: {
                  value: modelKey,
                  options: Object.fromEntries(Object.entries(BIN_MODELS.dumpster).map(([k, figures]) => [k, { figures }])),
                },
              },
            },
            specimen: {
              limits: {
                width: req("m", "width"),
                depth: req("m", "depth"),
                height: req("m", "height"),
                top: req("m", "top"),
                baseDepth: req("m", "baseDepth"),
                mass: req("kg", "mass"),
              },
              ...(params.model !== undefined
                ? { choices: { model: { value: params.model, options: { none: {} } } } }
                : {}),
            },
          },
        },
      },
      fixed: numeric,
      constraints: constraints as readonly IAutoMovieModelConstraint<string>[],
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive("m", "Dumpster width."),
        depth: AutoMovieArchetypeDraw.limitPositive("m", "Dumpster lid depth."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "Dumpster front height."),
        top: AutoMovieArchetypeDraw.limitPositive("m", "Dumpster back height."),
        baseDepth: AutoMovieArchetypeDraw.limitPositive("m", "Dumpster base depth."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Dumpster mass."),
        wall: AutoMovieArchetypeDraw.limitPositive("m", "Steel wall thickness."),
        waist: AutoMovieArchetypeDraw.limitPositive("m", "Dumpster waist height."),
        lidThickness: AutoMovieArchetypeDraw.limitPositive("m", "Lid thickness."),
        pocketWidth: AutoMovieArchetypeDraw.limitPositive("m", "Fork pocket width."),
        pocketHeight: AutoMovieArchetypeDraw.limitPositive("m", "Fork pocket height."),
        lidTravel: AutoMovieArchetypeDraw.limitAngle(0, 270, "Dumpster lid hinge travel."),
      },
    }),
    uses: {
      frame: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: place([0, 0, 0]), accepts: "both" },
            body: { frame: place([0, 0, 0], [0, 1, 0], [0, 0, 1]), accepts: "support" },
            "side-left": { frame: place([sideX, 0, 0], [0, 1, 0], [0, 0, 1]), accepts: "support" },
            "side-right": { frame: place([mul([-1, sideX]), 0, 0], [0, 1, 0], [0, 0, 1]), accepts: "support" },
            "pocket-left": { frame: place([pocketCenterX, pocketCenterY, 0]), accepts: "support" },
            "pocket-right": { frame: place([mul([-1, pocketCenterX]), pocketCenterY, 0]), accepts: "support" },
            lid: { frame: place([0, backTop, back], [-1, 0, 0], [0, 0, 1]), accepts: "support" },
            face: { frame: bodySites.face.frame, accepts: "support" },
            mouth: { frame: bodySites.mouth.frame, accepts: "support" },
          },
          bodySites,
        ),
      ),
      body: AutoMovieArchetypePart.use(solidLeaf({ type: "extrusion", outer: run, wall: { thickness: wall, open: true }, depth: diff(bodyW, mul([2, wall])) }, "steel", colors.body, 5)),
      "side-left": AutoMovieArchetypePart.use(solidLeaf({ type: "extrusion", outer: run, depth: wall }, "steel", colors.body, 2)),
      "side-right": AutoMovieArchetypePart.use(solidLeaf({ type: "extrusion", outer: run, depth: wall }, "steel", colors.body, 2)),
      "pocket-left": AutoMovieArchetypePart.use(solidLeaf(pocketShape, "steel", colors.body, 0.8)),
      "pocket-right": AutoMovieArchetypePart.use(solidLeaf(pocketShape, "steel", colors.body, 0.8)),
      lid: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: { type: "box", width: bodyW, height: lidThickness, depth: lidLength }, material: "plastic", color: colors.lid, weight: { type: "allocated", share: 1.5 } },
          ports: { hinge: { frame: place([0, diff(backTop, lidMidY), back], [-1, 0, 0], [0, 0, 1]), accepts: "base" } },
          drawing: LID_DRAWING,
        }),
      ),
    },
    joins: {
      body: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "body"), AutoMovieArchetypePart.ref("body", "origin")),
      "side-left": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "side-left"), AutoMovieArchetypePart.ref("side-left", "origin")),
      "side-right": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "side-right"), AutoMovieArchetypePart.ref("side-right", "origin")),
      "pocket-left": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "pocket-left"), AutoMovieArchetypePart.ref("pocket-left", "origin")),
      "pocket-right": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "pocket-right"), AutoMovieArchetypePart.ref("pocket-right", "origin")),
      lid: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "lid"), AutoMovieArchetypePart.ref("lid", "hinge"), [0, lidTravel]),
    },
    controls: { lid: { joint: "lid" } },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      face: AutoMovieArchetypePart.ref("frame", "face"),
      mouth: AutoMovieArchetypePart.ref("frame", "mouth"),
      "pocket-left": AutoMovieArchetypePart.ref("frame", "pocket-left"),
      "pocket-right": AutoMovieArchetypePart.ref("frame", "pocket-right"),
    },
    sites: {
      face: AutoMovieArchetypePart.ref("frame", "face"),
      mouth: AutoMovieArchetypePart.ref("frame", "mouth"),
      "pocket-left": AutoMovieArchetypePart.ref("frame", "pocket-left"),
      "pocket-right": AutoMovieArchetypePart.ref("frame", "pocket-right"),
    },
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [["pocket-left", "pocket-right"]],
        }),
      ],
    },
    totalKg: mass,
  });
}
