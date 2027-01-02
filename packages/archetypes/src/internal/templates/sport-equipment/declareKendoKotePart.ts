import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a kendo kote gauntlet with tubular cuff, split palm, hollow mitten, thumb and wrist hinge. */
export function declareKendoKotePart(input: {
  readonly width?: M;
  readonly height?: M;
  readonly depth?: M;
  readonly padThickness?: M;
  readonly cuffLength?: M;
  readonly cuffDiameter?: M;
  readonly wristBend?: M;
  readonly wearReach?: M;
  readonly strikeReach?: M;
  readonly thumbDiameter?: M;
  readonly thumbLength?: M;
  readonly thumbGap?: M;
  readonly thumbSpread?: M;
  readonly massKg?: M;
  readonly hand?: "left" | "right";
  readonly pressed?: IAutoMovieRigMaterial.IPressed;
  readonly colors?: Readonly<Partial<Record<"cuff" | "pad", string>>>;
} = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 0.13;
  const height = input.height ?? 0.3;
  const depth = input.depth ?? 0.1;
  const pad = input.padThickness ?? 0.015;
  const cuffLength = input.cuffLength ?? AutoMovieArchetypeMeasure.product([0.5, height]);
  const cuffDiameter = input.cuffDiameter ?? AutoMovieArchetypeMeasure.product([1.1, depth]);
  const wristBend = input.wristBend ?? 30;
  const wearReach = input.wearReach ?? AutoMovieArchetypeMeasure.product([1 / 6, height]);
  const strikeReach = input.strikeReach ?? AutoMovieArchetypeMeasure.product([0.15, height]);
  const thumbDiameter = input.thumbDiameter ?? AutoMovieArchetypeMeasure.product([0.55, depth]);
  const thumbLength = input.thumbLength ?? AutoMovieArchetypeMeasure.product([0.25, height]);
  const thumbGap = input.thumbGap ?? 70;
  const thumbSpread = input.thumbSpread ?? 40;
  const massKg = input.massKg ?? 0.25;
  const side: 1 | -1 = input.hand === "left" ? -1 : 1;
  const colors = { cuff: "#6d4b2f", pad: "#27304a", ...input.colors };

  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const cuffR = AutoMovieArchetypeMeasure.product([0.5, cuffDiameter]);
  const thumbR = AutoMovieArchetypeMeasure.product([0.5, thumbDiameter]);
  const outer = {
    x: AutoMovieArchetypeMeasure.product([0.5, width]),
    y: AutoMovieArchetypeMeasure.product([0.5, depth]),
  };
  const inner = {
    x: AutoMovieArchetypeMeasure.difference(outer.x, pad),
    y: AutoMovieArchetypeMeasure.difference(outer.y, pad),
  };
  const start = side > 0 ? 0 : 180;
  const gap = AutoMovieArchetypeMeasure.product([0.5, thumbGap]);
  const from = AutoMovieArchetypeMeasure.sum([start, gap]);
  const to = AutoMovieArchetypeMeasure.difference(start + 360, gap);
  const opening = thumbDiameter;
  const closed = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.difference(height, pad),
    AutoMovieArchetypeMeasure.sum([cuffLength, opening]),
  );
  const thumbBaseY = AutoMovieArchetypeMeasure.sum([cuffLength, AutoMovieArchetypeMeasure.product([0.5, opening])]);
  const thumbBodyLen = AutoMovieArchetypeMeasure.difference(thumbLength, pad);
  const thumbAngle = AutoMovieArchetypeMeasure.product([-side, thumbSpread]);
  const thumbX = AutoMovieArchetypeMeasure.product([side, outer.x]);

  const cuffLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material: "fabric",
      color: colors.cuff,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: cuffR, inner: AutoMovieArchetypeMeasure.difference(cuffR, pad) },
          { y: cuffLength, outer: cuffR, inner: AutoMovieArchetypeMeasure.difference(cuffR, pad) },
        ],
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
    drawing: SPORT_DRAWINGS.kendoKoteCuff,
  });

  const palmLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material: "fabric",
      color: colors.pad,
      weight: { type: "allocated" },
      shape: {
        type: "extrusion",
        outer: [
          { center: { x: 0, y: 0 }, radii: outer, from, to },
          { center: { x: 0, y: 0 }, radii: inner, from: to, to: from },
        ],
        depth: opening,
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });

  const mittenLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material: "fabric",
      color: colors.pad,
      weight: { type: "allocated" },
      shape: {
        type: "extrusion",
        outer: [{ center: { x: 0, y: 0 }, radii: outer, from: 0, to: 360 }],
        holes: [[{ center: { x: 0, y: 0 }, radii: inner, from: 0, to: 360 }]],
        depth: closed,
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });

  const tipLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material: "fabric",
      color: colors.pad,
      weight: { type: "allocated" },
      shape: {
        type: "extrusion",
        outer: [{ center: { x: 0, y: 0 }, radii: outer, from: 0, to: 360 }],
        depth: pad,
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });

  const thumbLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material: "fabric",
      color: colors.pad,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: thumbR, inner: AutoMovieArchetypeMeasure.difference(thumbR, pad) },
          { y: thumbBodyLen, outer: thumbR, inner: AutoMovieArchetypeMeasure.difference(thumbR, pad) },
        ],
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });

  const thumbTipLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material: "fabric",
      color: colors.pad,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: thumbR },
          { y: pad, outer: thumbR },
        ],
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(0, thumbBodyLen), 0], []), "both") },
    drawing: SPORT_DRAWINGS.bar,
  });

  const koteSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      [0, AutoMovieArchetypeMeasure.difference(cuffLength, strikeReach), AutoMovieArchetypeMeasure.product([-1, cuffR])],
      SPORT_FRAMES.Y_TO_NEG_Z,
    ),
  });
  const wearSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      [0, AutoMovieArchetypeMeasure.sum([cuffLength, wearReach]), AutoMovieArchetypeMeasure.difference(pad, AutoMovieArchetypeMeasure.product([0.5, depth]))],
      SPORT_FRAMES.Y_TO_POS_Z,
    ),
  });

  const cuffFrame = AutoMovieArchetypePart.frame(
    {
      base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
      cuffMount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
      wristMount: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.quaternion([0, cuffLength, AutoMovieArchetypeMeasure.product([0.5, depth])], SPORT_FRAMES.Y_TO_POS_X),
        "both",
      ),
      kote: AutoMovieArchetypeLocalFrame.port(koteSite.frame, "support"),
    },
    { kote: koteSite },
  );

  const wristRefFrame = AutoMovieArchetypeLocalFrame.quaternion(
    [0, cuffLength, AutoMovieArchetypeMeasure.product([0.5, depth])],
    SPORT_FRAMES.Y_TO_POS_X,
  );
  const mittenPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(wristRefFrame, "both"),
    palmMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, thumbBaseY, 0], SPORT_FRAMES.Y_TO_POS_Z), "support"),
    mittenMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion(
        [0, AutoMovieArchetypeMeasure.sum([cuffLength, opening, AutoMovieArchetypeMeasure.product([0.5, closed])]), 0],
        SPORT_FRAMES.Y_TO_POS_Z,
      ),
      "support",
    ),
    tipMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion(
        [0, AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, pad])), 0],
        SPORT_FRAMES.Y_TO_POS_Z,
      ),
      "support",
    ),
    thumbMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.turns([thumbX, thumbBaseY, 0], [{ axis: "z", degrees: thumbAngle }]),
      "support",
    ),
    wear: AutoMovieArchetypeLocalFrame.port(wearSite.frame, "support"),
  };
  const mittenAssembly = AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mittenPorts, { wear: wearSite })),
      palm: AutoMovieArchetypePart.use(palmLeaf),
      mitten: AutoMovieArchetypePart.use(mittenLeaf),
      tip: AutoMovieArchetypePart.use(tipLeaf),
      thumb: AutoMovieArchetypePart.use(thumbLeaf),
      thumbTip: AutoMovieArchetypePart.use(thumbTipLeaf),
    },
    joins: {
      palm: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "palmMount"), AutoMovieArchetypePart.ref("palm", "base")),
      mitten: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mittenMount"), AutoMovieArchetypePart.ref("mitten", "base")),
      tip: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "tipMount"), AutoMovieArchetypePart.ref("tip", "base")),
      thumb: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "thumbMount"), AutoMovieArchetypePart.ref("thumb", "base")),
      thumbTip: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "thumbMount"), AutoMovieArchetypePart.ref("thumbTip", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      wear: AutoMovieArchetypePart.ref("frame", "wear"),
    },
    sites: {
      wear: AutoMovieArchetypePart.ref("frame", "wear"),
    },
  });

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(cuffFrame),
      cuff: AutoMovieArchetypePart.use(cuffLeaf),
      mitten: AutoMovieArchetypePart.use(mittenAssembly),
    },
    joins: {
      cuff: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "cuffMount"), AutoMovieArchetypePart.ref("cuff", "base")),
      wrist: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "wristMount"), AutoMovieArchetypePart.ref("mitten", "base"), [0, wristBend]),
    },
    controls: { wrist: { joint: "wrist" } },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      kote: AutoMovieArchetypePart.ref("frame", "kote"),
      wear: AutoMovieArchetypePart.ref("mitten", "wear"),
    },
    sites: {
      kote: AutoMovieArchetypePart.ref("frame", "kote"),
      wear: AutoMovieArchetypePart.ref("mitten", "wear"),
    },
    totalKg: massKg,
    ...(input.pressed === undefined ? {} : { rig: { materials: [{ id: "fabric", pressed: input.pressed }] } }),
  });
}
