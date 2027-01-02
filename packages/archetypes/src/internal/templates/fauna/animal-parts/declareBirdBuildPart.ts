import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBall,
  IAutoMoviePartFixed,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeBird } from "../../../../templates/animals/AutoMovieArchetypeBird";
import { AutoMovieArchetypeLocalFrame } from "../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { BIRD_BUILD } from "../bird-geometry/BIRD_BUILD";
import { BIRD_COLORS } from "../bird-geometry/BIRD_COLORS";
import type { PartMeasure } from "./PartMeasure";

type Join = IAutoMoviePartFixed | IAutoMoviePartAxis | IAutoMoviePartBall;

const IDENTITY_Q: readonly [number, number, number, number] = [0, 0, 0, 1];
const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

const scaled = (f: PartMeasure, v: PartMeasure): PartMeasure =>
  f === 0 ? 0 : AutoMovieArchetypeMeasure.product([f, v]);
const diff = (a: PartMeasure, b: PartMeasure): PartMeasure =>
  AutoMovieArchetypeMeasure.difference(a, b);
const add = (a: PartMeasure, b: PartMeasure): PartMeasure =>
  AutoMovieArchetypeMeasure.sum([a, b]);
const mul = (a: PartMeasure, b: PartMeasure): PartMeasure =>
  AutoMovieArchetypeMeasure.product([a, b]);
const ratio = (a: PartMeasure, b: PartMeasure): PartMeasure =>
  AutoMovieArchetypeMeasure.ratio(a, b);
const neg = (v: PartMeasure): PartMeasure => AutoMovieArchetypeMeasure.product([-1, v]);

/**
 * Pure two-layer bird builder honoring explicit bone lengths (`boneLength`,
 * `humerus`, `ulna`, `tibiotarsus`, `tarsometatarsus`, `middleToe`, `tailRoot`,
 * `tibiaHidden`) and publishing `bill`, `head`, `trunk`, `tail`,
 * `<side>-arm-wing`, `<side>-hand-wing`, `<side>-tibiotarsus`,
 * `<side>-tarsometatarsus`, `<side>-toes` plus shoulder/wrist/knee/hock/foot joins.
 */
export function declareBirdBuildPart(
  input: AutoMovieArchetypeBird.IPartParams & {
    readonly build: Partial<AutoMovieArchetypeBird.IBuild>;
    readonly colors?: Readonly<Partial<Record<AutoMovieArchetypeBird.Colored, string>>>;
  },
): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeBird.IBuild = { ...BIRD_BUILD, ...input.build };
  const colors = { ...BIRD_COLORS, ...input.colors };
  const material = input.material ?? "skin";
  const length: PartMeasure = input.length ?? 0.33;
  const span: PartMeasure = input.span ?? 0.585;
  const massKg: PartMeasure = input.massKg ?? 0.3225;

  const armShare: PartMeasure = ratio(add(build.humerus, build.ulna), build.boneLength);
  const armLen = mul(armShare, length);
  const trunkR = scaled(build.trunkRadius, length);
  const trunkHalf = scaled(build.trunkReach, length);
  const headR = scaled(build.headRadius, length);
  const billAhead: PartMeasure = AutoMovieArchetypeMeasure.sum([build.neckReach, build.bill, build.headRadius]);
  const tailDepthShare: PartMeasure = diff(
    diff(diff(1, billAhead), mul(2, build.trunkReach)),
    mul(build.tailRoot, build.trunkRadius),
  );
  const tailDepth = mul(tailDepthShare, length);
  const thickness = scaled(build.wingThickness, length);
  const legR = scaled(build.legRadius, length);

  const aspect: PartMeasure = typeof build.aspectRatio === "number" ? build.aspectRatio : 6.5;
  const chordSpan: PartMeasure = ratio(span, aspect);
  const armChord = mul(build.armChord, chordSpan);
  const lead = mul(build.leadShare, armChord);
  const tipChord = mul(build.tipChord, chordSpan);
  const aft = diff(armChord, lead);

  const toeLen = mul(ratio(build.middleToe, build.boneLength), length);
  const tibiaCos = AutoMovieArchetypeMeasure.cos(build.tibiaSlope);
  const tibiaSin = AutoMovieArchetypeMeasure.sin(build.tibiaSlope);
  const tarsusCos = AutoMovieArchetypeMeasure.cos(build.tarsusSlope);
  const tarsusSin = AutoMovieArchetypeMeasure.sin(build.tarsusSlope);
  const tibiaTotal: PartMeasure = mul(ratio(build.tibiotarsus, build.boneLength), length);
  const tibiaHiddenLen: PartMeasure = mul(build.tibiaHidden, tibiaTotal);
  const tibiaShownLen: PartMeasure = mul(neg(diff(1, build.tibiaHidden)), tibiaTotal);
  const tibiaY0 = mul(tibiaHiddenLen, tibiaCos);
  const tibiaZ0 = mul(tibiaHiddenLen, tibiaSin);
  const tibiaY1 = mul(tibiaShownLen, tibiaCos);
  const tibiaZ1 = mul(tibiaShownLen, tibiaSin);
  const shankLen: PartMeasure = mul(ratio(build.tarsometatarsus, build.boneLength), length);
  const shankDy = mul(neg(shankLen), tarsusCos);
  const shankDz = mul(shankLen, tarsusSin);

  // Place trunk axis so the toes' lower faces (legR below their top) rest on y = 0.
  const bellyDrop = add(neg(trunkR), add(tibiaY1, shankDy));
  const trunkY = add(neg(bellyDrop), legR);

  const trunkPorts: Record<string, ReturnType<typeof AutoMovieArchetypeLocalFrame.port>> = {
    base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base"),
    headMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([0, add(trunkR, scaled(build.neckRise, length)), add(trunkHalf, scaled(build.neckReach, length))], IDENTITY_Q),
      "support",
    ),
    tailMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([0, 0, neg(add(trunkHalf, mul(build.tailRoot, trunkR)))], IDENTITY_Q),
      "support",
    ),
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    root: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame({
        base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base"),
        trunkMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, trunkY, 0], IDENTITY_Q), "support"),
      }),
    ),
    head: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "sphere", radius: headR }, material, color: colors.hood, weight: { type: "allocated", share: 0.08 } },
        ports: {
          base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base"),
          billMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "support"),
        },
      }),
    ),
    bill: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "strut",
            radius: scaled(build.billRadius, length),
            from: { part: null, offset: { x: 0, y: 0, z: mul(build.billRoot, headR) } },
            to: { part: null, offset: { x: 0, y: 0, z: add(headR, scaled(build.bill, length)) } },
            round: true,
          },
          material: "keratin",
          color: colors.bill,
          weight: { type: "allocated", share: 0.02 },
        },
        ports: { base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base") },
      }),
    ),
    tail: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: scaled(build.tailWidth, length), height: thickness, depth: tailDepth },
          material,
          color: colors.plumage,
          weight: { type: "allocated", share: 0.06 },
        },
        ports: {
          base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, scaled(0.5, tailDepth)], IDENTITY_Q), "base"),
        },
      }),
    ),
  };

  const joins: Record<string, Join> = {
    trunkMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "trunkMount"), AutoMovieArchetypePart.ref("trunk", "base")),
    headMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
    billMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("head", "billMount"), AutoMovieArchetypePart.ref("bill", "base")),
    tailMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "tailMount"), AutoMovieArchetypePart.ref("tail", "base")),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};
  const pairs: (readonly [string, string])[] = [];

  for (const [side, x] of SIDES) {
    const shX = mul(x, mul(build.shoulderInset, trunkR));
    const shY = mul(build.shoulderRise, trunkR);
    const shZ = scaled(build.shoulderAhead, length);
    const armWing = `${side}-arm-wing`;
    const handWing = `${side}-hand-wing`;
    const shJoint = `${side}Shoulder`;
    const wrJoint = `${side}Wrist`;
    const handLen = diff(mul(x, scaled(0.5, span)), mul(x, add(mul(build.shoulderInset, trunkR), armLen)));

    trunkPorts[`${shJoint}_from`] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing([shX, shY, shZ], [0, 0, x], [x, 0, 0]),
      "support",
    );
    uses[armWing] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: armLen, height: thickness, depth: armChord },
          material,
          color: colors.plumage,
          weight: { type: "allocated", share: 0.06 },
        },
        ports: {
          base: AutoMovieArchetypeLocalFrame.port(
            AutoMovieArchetypeLocalFrame.facing([mul(x, scaled(-0.5, armLen)), 0, diff(scaled(0.5, armChord), lead)], [0, 0, x], [x, 0, 0]),
            "base",
          ),
          wrist: AutoMovieArchetypeLocalFrame.port(
            AutoMovieArchetypeLocalFrame.facing([mul(x, scaled(0.5, armLen)), 0, diff(scaled(0.5, armChord), lead)], [0, x, 0], [x, 0, 0]),
            "support",
          ),
        },
      }),
    );
    uses[handWing] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "extrusion",
            outer: [
              { x: 0, y: lead },
              { x: handLen, y: 0 },
              { x: handLen, y: scaled(-1, tipChord) },
              { x: 0, y: scaled(-1, aft) },
            ],
            holes: [],
            depth: thickness,
          },
          material,
          color: colors.primaries,
          weight: { type: "allocated", share: 0.04 },
        },
        ports: {
          // Rx(+90)^T * R_w maps profile XY flat into world XZ, depth Z down along -Y,
          // starting one thickness below the arm wing.
          base: AutoMovieArchetypeLocalFrame.port(
            AutoMovieArchetypeLocalFrame.facing([0, 0, scaled(-1, thickness)], [0, 0, -x], [x, 0, 0]),
            "base",
          ),
        },
      }),
    );
    joins[shJoint] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("trunk", `${shJoint}_from`), AutoMovieArchetypePart.ref(armWing, "base"), [-build.stroke, build.stroke]);
    joins[wrJoint] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(armWing, "wrist"), AutoMovieArchetypePart.ref(handWing, "base"), [0, build.tuck]);
    controls[shJoint] = { joint: shJoint };
    controls[wrJoint] = { joint: wrJoint };

    const tibia = `${side}-tibiotarsus`;
    const shank = `${side}-tarsometatarsus`;
    const toes = `${side}-toes`;
    const knee = `${side}Knee`;
    const hock = `${side}Hock`;
    const foot = `${side}Foot`;
    const hipX = mul(x, mul(build.legInset, trunkR));
    const hipY = neg(trunkR);
    const lateral = { x: 1, y: 0, z: 0 };

    trunkPorts[`${knee}_from`] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([hipX, hipY, 0], IDENTITY_Q), "support");
    uses[tibia] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "strut",
            radius: legR,
            from: { part: null, offset: { x: 0, y: tibiaY0, z: tibiaZ0 } },
            to: { part: null, offset: { x: 0, y: tibiaY1, z: tibiaZ1 } },
            round: true,
          },
          material: "keratin",
          color: colors.legs,
          weight: { type: "allocated", share: 0.02 },
        },
        ports: {
          base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base"),
          hock: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, tibiaY1, tibiaZ1], IDENTITY_Q), "support"),
        },
      }),
    );
    uses[shank] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "strut",
            radius: legR,
            from: { part: null, offset: { x: 0, y: 0, z: 0 } },
            to: { part: null, offset: { x: 0, y: shankDy, z: shankDz } },
            round: true,
          },
          material: "keratin",
          color: colors.legs,
          weight: { type: "allocated", share: 0.015 },
        },
        ports: {
          base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base"),
          foot: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, shankDy, shankDz], IDENTITY_Q), "support"),
        },
      }),
    );
    uses[toes] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: scaled(2, legR), height: legR, depth: toeLen },
          material: "keratin",
          color: colors.legs,
          weight: { type: "allocated", share: 0.01 },
        },
        ports: {
          base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, scaled(0.5, legR), scaled(-0.5, toeLen)], IDENTITY_Q), "base"),
        },
        sites: {
          sole: {
            frame: AutoMovieArchetypeLocalFrame.quaternion([0, scaled(-0.5, legR), scaled(-0.5, toeLen)], IDENTITY_Q),
            surface: { type: "round", radius: legR },
            holds: { turnY: { type: "open" } },
          },
        },
      }),
    );
    const straight: PartMeasure = add(build.tibiaSlope, build.tarsusSlope);
    joins[knee] = AutoMovieArchetypePart.ball(AutoMovieArchetypePart.ref("trunk", `${knee}_from`), AutoMovieArchetypePart.ref(tibia, "base"), {
      axis: { x: 0, y: neg(tibiaCos), z: neg(tibiaSin) },
      side: lateral,
      x: { range: { least: scaled(-0.5, build.kneeFlexion), most: scaled(0.5, build.kneeFlexion) }, rest: 0 },
      y: { range: { least: scaled(-0.5, build.kneeAbduction), most: scaled(0.5, build.kneeAbduction) }, rest: 0 },
      twist: { range: { least: scaled(-0.5, build.kneeTwist), most: scaled(0.5, build.kneeTwist) }, rest: 0 },
    });
    joins[hock] = AutoMovieArchetypePart.ball(AutoMovieArchetypePart.ref(tibia, "hock"), AutoMovieArchetypePart.ref(shank, "base"), {
      axis: { x: 0, y: neg(tarsusCos), z: tarsusSin },
      side: lateral,
      x: { range: { least: diff(straight, build.hockFlexion), most: straight }, rest: 0 },
      y: { range: { least: 0, most: 0 }, rest: 0 },
      twist: { range: { least: scaled(-0.5, build.hockTwist), most: scaled(0.5, build.hockTwist) }, rest: 0 },
    });
    joins[foot] = AutoMovieArchetypePart.ball(AutoMovieArchetypePart.ref(shank, "foot"), AutoMovieArchetypePart.ref(toes, "base"), {
      axis: { x: 0, y: 0, z: 1 },
      side: lateral,
      x: { range: { least: -build.toeTurn, most: build.toeTurn }, rest: 0 },
      y: { range: { least: 0, most: 0 }, rest: 0 },
      twist: { range: { least: 0, most: 0 }, rest: 0 },
    });
    controls[knee] = { joint: knee, axis: "x" };
    controls[hock] = { joint: hock, axis: "x" };
    controls[foot] = { joint: foot, axis: "x" };
    sites[`${side}Sole`] = AutoMovieArchetypePart.ref(toes, "sole");
    if (x > 0) {
      pairs.push(["leftShoulder", "rightShoulder"], ["leftWrist", "rightWrist"], ["leftKnee", "rightKnee"], ["leftHock", "rightHock"], ["leftFoot", "rightFoot"], ["leftSole", "rightSole"]);
    }
  }

  uses.trunk = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.leaf({
      element: {
        shape: {
          type: "strut",
          radius: trunkR,
          from: { part: null, offset: { x: 0, y: 0, z: scaled(-1, trunkHalf) } },
          to: { part: null, offset: { x: 0, y: 0, z: trunkHalf } },
          round: true,
        },
        material,
        color: colors.plumage,
        weight: { type: "allocated", share: 0.56 },
      },
      ports: trunkPorts,
      ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
    }),
  );

  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    controls,
    sites,
    rig: { symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across: "x", pairs })] },
    totalKg: massKg,
  });
}
