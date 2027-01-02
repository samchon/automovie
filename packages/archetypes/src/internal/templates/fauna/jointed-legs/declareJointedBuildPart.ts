import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBall,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
  IAutoMovieRigFreedom,
  IAutoMovieRigRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { PartMeasure } from "../animal-parts/PartMeasure";
import type { IJointedBuild } from "./IJointedBuild";

type Point = IJointedBuild.Point;
type Copy = { readonly sign: 1 | -1; readonly prefix: "" | "left" | "right" };
type Bind<T> = IAutoMovieModelDeclaration.IBind<T, string>;
type Join = IAutoMoviePartFixed | IAutoMoviePartAxis | IAutoMoviePartBall;

const ROUND = { latitudes: 10, longitudes: 20 } as const;
const IDENTITY_Q: readonly [number, number, number, number] = [0, 0, 0, 1];

function copiesOf(paired?: boolean): readonly Copy[] {
  return paired
    ? [
        { sign: 1, prefix: "left" },
        { sign: -1, prefix: "right" },
      ]
    : [{ sign: 1, prefix: "" }];
}

type MeasurePoint = readonly [PartMeasure, PartMeasure, PartMeasure];

function diffPt(a: Point, b: Point, size: PartMeasure, sign: 1 | -1): MeasurePoint {
  const d = (x: PartMeasure, y: PartMeasure): PartMeasure =>
    x === y ? 0 : AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(x, y), size]);
  return [
    d(AutoMovieArchetypeMeasure.product([sign, a[0]]), AutoMovieArchetypeMeasure.product([sign, b[0]])),
    d(a[1], b[1]),
    d(a[2], b[2]),
  ];
}

function wayOf([x, y, z]: Point, sign: 1 | -1): MeasurePoint {
  return [sign === 1 ? x : AutoMovieArchetypeMeasure.product([sign, x]), y, z];
}

function axisOf([x, y, z]: Point, sign: 1 | -1): MeasurePoint {
  return [
    x,
    sign === 1 ? y : AutoMovieArchetypeMeasure.product([sign, y]),
    sign === 1 ? z : AutoMovieArchetypeMeasure.product([sign, z]),
  ];
}

function unitVector([x, y, z]: MeasurePoint): Bind<IAutoMovieVector3> {
  if (x === 0 && y === 0 && z === 0) return { x: 0, y: 0, z: -1 };
  const nonzero = (x !== 0 ? 1 : 0) + (y !== 0 ? 1 : 0) + (z !== 0 ? 1 : 0);
  if (nonzero === 1) {
    const single = x !== 0 ? x : y !== 0 ? y : z;
    if (single === 1 || single === -1) return { x, y, z };
  }
  const len = AutoMovieArchetypeMeasure.sqrt(
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([x, x]),
      AutoMovieArchetypeMeasure.product([y, y]),
      AutoMovieArchetypeMeasure.product([z, z]),
    ]),
  );
  return {
    x: x === 0 ? 0 : AutoMovieArchetypeMeasure.ratio(x, len),
    y: y === 0 ? 0 : AutoMovieArchetypeMeasure.ratio(y, len),
    z: z === 0 ? 0 : AutoMovieArchetypeMeasure.ratio(z, len),
  };
}

function limbLateral(root: Point, tip: Point, sign: 1 | -1): Bind<IAutoMovieVector3> {
  if (root[2] === tip[2] && tip[0] === root[0]) return { x: -1, y: 0, z: 0 };
  const lx: PartMeasure = AutoMovieArchetypeMeasure.difference(root[2], tip[2]);
  const lz: PartMeasure = AutoMovieArchetypeMeasure.difference(tip[0], root[0]);
  return unitVector([lx, 0, sign === 1 ? lz : AutoMovieArchetypeMeasure.product([sign, lz])]);
}

function mirroredRange(
  range: Bind<IAutoMovieRigRange> | undefined,
  sign: 1 | -1,
): Bind<IAutoMovieRigFreedom> {
  if (range === undefined) return { range: null, rest: 0 };
  if (sign > 0) return { range, rest: 0 };
  const r = range as IAutoMovieRigRange;
  return {
    range: {
      least: AutoMovieArchetypeMeasure.product([-1, r.most]),
      most: AutoMovieArchetypeMeasure.product([-1, r.least]),
    },
    rest: 0,
  };
}

function flexionFreedom(
  range: Bind<IAutoMovieRigRange> | undefined,
): Bind<IAutoMovieRigFreedom> {
  return range === undefined ? { range: null, rest: 0 } : { range, rest: 0 };
}

function mirrorPairsOf<Colored extends string>(
  build: IJointedBuild<Colored>,
): (readonly [string, string])[] {
  return [
    ...build.bodies.flatMap(({ id, paired, joint }) =>
      paired ? (joint !== undefined ? [joint.id, id] : [id]) : [],
    ),
    ...build.limbs.flatMap(({ id, paired, points }) =>
      paired ? [id, ...points.slice(1).map((_, i) => `${id}Joint${i + 1}`)] : [],
    ),
  ].map((name) => [`left${name}`, `right${name}`]);
}

/**
 * Compile an authored {@link IJointedBuild} into a pure two-layer
 * {@link IAutoMoviePartAssembly} with direct root-level part names, exact joint
 * frames, mirrored copies and verbatim `totalKg` mass reporting.
 */
export function declareJointedBuildPart<Colored extends string>(input: {
  readonly build: IJointedBuild<Colored>;
  readonly size: PartMeasure;
  readonly massKg: PartMeasure;
  readonly material: string;
  readonly colors: Readonly<Record<Colored, string>>;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const { build, size, massKg, material, colors } = input;
  const colorOf = (key: Colored | `#${string}`): string =>
    Object.hasOwn(colors, key) ? colors[key as Colored] : key;
  const scale = (v: number): PartMeasure => (v === 0 ? 0 : AutoMovieArchetypeMeasure.product([v, size]));

  const jointOwners = new Map<string, { readonly use: string; readonly anchor: Point }>();
  for (const body of build.bodies) {
    if (body.joint === undefined) continue;
    for (const { prefix } of copiesOf(body.paired)) {
      const id = `${prefix}${body.id}`;
      jointOwners.set(`${prefix}${body.joint.id}`, { use: id, anchor: body.joint.at });
    }
  }
  for (const limb of build.limbs) {
    for (const { prefix } of copiesOf(limb.paired)) {
      const id = `${prefix}${limb.id}`;
      limb.points.slice(1).forEach((_, i) => {
        const boneKey = `${id}${limb.bones?.[i] ?? `Bone${i + 1}`}`;
        jointOwners.set(`${prefix}${limb.id}Joint${i + 1}`, { use: boneKey, anchor: limb.points[i]! });
      });
    }
  }

  const resolveCarrier = (rides: string | undefined, prefix: Copy["prefix"]): { readonly use: string; readonly anchor: Point } => {
    if (rides !== undefined) {
      const prefixed = `${prefix}${rides}`;
      const own = jointOwners.get(prefixed);
      if (own !== undefined) return own;
      const shared = jointOwners.get(rides);
      if (shared !== undefined) return shared;
    }
    return { use: "ground", anchor: [0, 0, 0] };
  };

  const extraPorts = new Map<string, Record<string, ReturnType<typeof AutoMovieArchetypeLocalFrame.port>>>();
  const addPort = (
    useKey: string,
    portName: string,
    frame: Bind<import("@automovie/interface").IAutoMoviePartDeclaredFrame>,
    accepts: "base" | "support" | "both" = "support",
  ): void => {
    let ports = extraPorts.get(useKey);
    if (ports === undefined) {
      ports = {};
      extraPorts.set(useKey, ports);
    }
    ports[portName] = AutoMovieArchetypeLocalFrame.port(frame, accepts);
  };

  const leaves: Record<string, Omit<IAutoMoviePartLeaf, "type">> = {};
  const joins: Record<string, Join> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};

  for (const body of build.bodies) {
    for (const { sign, prefix } of copiesOf(body.paired)) {
      const id = `${prefix}${body.id}`;
      const carrier = resolveCarrier(body.rides, prefix);
      const { shape, joint } = body;
      const joinKey = joint === undefined ? `${id}Mount` : `${prefix}${joint.id}`;
      const childAnchor: Point = joint === undefined
        ? (shape.type === "rod" ? shape.from : shape.at)
        : joint.at;
      const parentPort = `${joinKey}_from`;
      const childPort = "base";
      const relAt = diffPt(childAnchor, carrier.anchor, size, sign);

      let partShape: Bind<IAutoMoviePartLeaf.Shape>;
      let baseOffset: readonly [PartMeasure, PartMeasure, PartMeasure] = [0, 0, 0];
      let turnedFrame = false;

      if (shape.type === "rod") {
        const fromOff = diffPt(shape.from, childAnchor, size, sign);
        const toOff = diffPt(shape.to, childAnchor, size, sign);
        partShape = {
          type: "strut",
          radius: scale(shape.radius),
          from: { part: null, offset: { x: fromOff[0], y: fromOff[1], z: fromOff[2] } },
          to: { part: null, offset: { x: toOff[0], y: toOff[1], z: toOff[2] } },
          round: true,
        };
      } else if (shape.type === "turned") {
        turnedFrame = true;
        partShape = {
          type: "ring",
          profile: shape.profile.map(([r, along]) => ({ x: scale(r), y: scale(along) })),
          segments: ROUND.longitudes,
        };
        if (joint !== undefined) baseOffset = diffPt(childAnchor, shape.at, size, sign);
      } else {
        const [rx, ry, rz] = shape.radii;
        partShape = {
          type: "ellipsoid",
          radii: { x: scale(rx), y: scale(ry), z: scale(rz) },
          ...ROUND,
        };
        if (joint !== undefined) baseOffset = diffPt(childAnchor, shape.at, size, sign);
      }

      if (joint?.type === "hinge") {
        const axis = axisOf(joint.axis, sign);
        const along = wayOf(joint.along, sign);
        addPort(carrier.use, parentPort, AutoMovieArchetypeLocalFrame.facing(relAt, axis, along), "support");
        addPort(
          id,
          childPort,
          turnedFrame
            ? AutoMovieArchetypeLocalFrame.turns(baseOffset, [{ axis: "x", degrees: -90 }])
            : AutoMovieArchetypeLocalFrame.facing(baseOffset, axis, along),
          "base",
        );
        joins[joinKey] = AutoMovieArchetypePart.hinge(
          AutoMovieArchetypePart.ref(carrier.use, parentPort),
          AutoMovieArchetypePart.ref(id, childPort),
          [-joint.reverse, joint.travel],
        );
        controls[joinKey] = { joint: joinKey };
      } else if (joint?.type === "ball") {
        const bone = unitVector(wayOf(joint.bone, sign));
        const lateral = unitVector(axisOf(joint.lateral, sign));
        addPort(carrier.use, parentPort, AutoMovieArchetypeLocalFrame.quaternion(relAt, IDENTITY_Q), "support");
        addPort(id, childPort, AutoMovieArchetypeLocalFrame.quaternion(baseOffset, IDENTITY_Q), "base");
        joins[joinKey] = AutoMovieArchetypePart.ball(
          AutoMovieArchetypePart.ref(carrier.use, parentPort),
          AutoMovieArchetypePart.ref(id, childPort),
          {
            axis: bone,
            side: lateral,
            x: flexionFreedom(joint.limits.flexion),
            y: mirroredRange(joint.limits.abduction, sign),
            twist: mirroredRange(joint.limits.twist, sign),
          },
        );
        controls[joinKey] = { joint: joinKey, axis: "x" };
      } else {
        addPort(
          carrier.use,
          parentPort,
          turnedFrame
            ? AutoMovieArchetypeLocalFrame.turns(relAt, [{ axis: "x", degrees: 90 }])
            : AutoMovieArchetypeLocalFrame.quaternion(relAt, IDENTITY_Q),
          "support",
        );
        addPort(id, childPort, AutoMovieArchetypeLocalFrame.quaternion(baseOffset, IDENTITY_Q), "base");
        joins[joinKey] = AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref(carrier.use, parentPort),
          AutoMovieArchetypePart.ref(id, childPort),
        );
      }

      leaves[id] = {
        element: {
          shape: partShape,
          material,
          color: colorOf(body.color),
          weight: { type: "allocated" },
        },
        ports: {},
        ...(id === build.root && input.drawing !== undefined ? { drawing: input.drawing } : {}),
      };
    }
  }

  for (const limb of build.limbs) {
    for (const { sign, prefix } of copiesOf(limb.paired)) {
      const id = `${prefix}${limb.id}`;
      const root = limb.points[0]!;
      const tip = limb.points.at(-1)!;
      const lateral = limbLateral(root, tip, sign);
      let prevUse = resolveCarrier(limb.rides, prefix).use;
      let prevAnchor = resolveCarrier(limb.rides, prefix).anchor;

      limb.points.slice(1).forEach((to, index) => {
        const from = limb.points[index]!;
        const isLast = index === limb.points.length - 2;
        const boneKey = `${id}${limb.bones?.[index] ?? `Bone${index + 1}`}`;
        const joinKey = `${id}Joint${index + 1}`;
        const limits = limb.joints[index] ?? {};
        const relAt = diffPt(from, prevAnchor, size, sign);
        const endOff = diffPt(to, from, size, sign);
        const boneAxis = unitVector([
          AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.difference(to[0], from[0])]),
          AutoMovieArchetypeMeasure.difference(to[1], from[1]),
          AutoMovieArchetypeMeasure.difference(to[2], from[2]),
        ]);
        const parentPort = `${joinKey}_from`;

        addPort(prevUse, parentPort, AutoMovieArchetypeLocalFrame.quaternion(relAt, IDENTITY_Q), "support");
        addPort(boneKey, "base", AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base");

        leaves[boneKey] = {
          element: {
            shape: {
              type: "strut",
              radius: scale(limb.radius),
              from: { part: null, offset: { x: 0, y: 0, z: 0 } },
              to: { part: null, offset: { x: endOff[0], y: endOff[1], z: endOff[2] } },
              ...(limb.foot && isLast ? { rim: "to" as const } : { round: true }),
            },
            material,
            color: colorOf(limb.color),
            weight: { type: "allocated" },
          },
          ports: {},
          ...(limb.foot && isLast
            ? {
                sites: {
                  foot: {
                    frame: AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q),
                    project: AutoMovieArchetypeLocalFrame.projectFarthest([0, -1, 0]),
                    surface: { type: "round", radius: scale(limb.radius) },
                    holds: { turnY: { type: "open" } },
                  },
                },
              }
            : {}),
        };

        joins[joinKey] = AutoMovieArchetypePart.ball(
          AutoMovieArchetypePart.ref(prevUse, parentPort),
          AutoMovieArchetypePart.ref(boneKey, "base"),
          {
            axis: boneAxis,
            side: lateral,
            x: flexionFreedom(limits.flexion),
            y: mirroredRange(limits.abduction, sign),
            twist: mirroredRange(limits.twist, sign),
          },
        );
        controls[joinKey] = { joint: joinKey, axis: "x" };
        if (limb.foot && isLast) sites[id] = AutoMovieArchetypePart.ref(boneKey, "foot");

        prevUse = boneKey;
        prevAnchor = from;
      });
    }
  }

  const groundPorts: Record<string, ReturnType<typeof AutoMovieArchetypeLocalFrame.port>> = {
    base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base"),
    ...(extraPorts.get("ground") ?? {}),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    ground: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(groundPorts)),
  };
  for (const [key, leaf] of Object.entries(leaves)) {
    uses[key] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        ...leaf,
        ports: { ...leaf.ports, ...(extraPorts.get(key) ?? {}) },
      }),
    );
  }

  const pairs = mirrorPairsOf(build);
  const mirror = pairs.length > 0
    ? [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across: "x", pairs })]
    : [];

  return AutoMovieArchetypePart.assemble({
    base: "ground",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("ground", "base") },
    controls,
    ...(Object.keys(sites).length > 0 ? { sites } : {}),
    ...(mirror.length > 0 ? { rig: { symmetries: mirror } } : {}),
    totalKg: massKg,
  });
}
