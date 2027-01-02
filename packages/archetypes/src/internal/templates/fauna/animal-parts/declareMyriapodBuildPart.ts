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

import type { AutoMovieArchetypeMyriapod } from "../../../../templates/animals/AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { MYRIAPOD_BUILD } from "../myriapod-geometry/MYRIAPOD_BUILD";
import { MYRIAPOD_COLORS } from "../myriapod-geometry/MYRIAPOD_COLORS";
import type { PartMeasure } from "./PartMeasure";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, string>;
type Join = IAutoMoviePartFixed | IAutoMoviePartAxis | IAutoMoviePartBall;

const IDENTITY_Q: readonly [number, number, number, number] = [0, 0, 0, 1];
const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

const scaled = (f: PartMeasure, v: PartMeasure): PartMeasure =>
  f === 0 ? 0 : AutoMovieArchetypeMeasure.product([f, v]);
const unit = (v: readonly [PartMeasure, PartMeasure, PartMeasure]): Bind<IAutoMovieVector3> => {
  if (v[0] === 0 && v[1] === 0 && v[2] === 0) return { x: 0, y: 0, z: -1 };
  const len = AutoMovieArchetypeMeasure.sqrt(
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([v[0], v[0]]),
      AutoMovieArchetypeMeasure.product([v[1], v[1]]),
      AutoMovieArchetypeMeasure.product([v[2], v[2]]),
    ]),
  );
  return {
    x: v[0] === 0 ? 0 : AutoMovieArchetypeMeasure.ratio(v[0], len),
    y: v[1] === 0 ? 0 : AutoMovieArchetypeMeasure.ratio(v[1], len),
    z: v[2] === 0 ? 0 : AutoMovieArchetypeMeasure.ratio(v[2], len),
  };
};
const rangeFreedom = (range: Bind<IAutoMovieRigRange> | undefined, flip: boolean): Bind<IAutoMovieRigFreedom> => {
  if (range === undefined) return { range: null, rest: 0 };
  if (!flip) return { range, rest: 0 };
  const r = range as IAutoMovieRigRange;
  return {
    range: {
      least: AutoMovieArchetypeMeasure.product([-1, r.most]),
      most: AutoMovieArchetypeMeasure.product([-1, r.least]),
    },
    rest: 0,
  };
};

/**
 * Pure two-layer myriapod builder preserving `body1`..`body{segments}`,
 * `segment2`..`segment{segments}` hinges, `leftLeg{r}Bone{b}` / `rightLeg{r}Bone{b}`
 * limbs with foot sites, feelers, and `"The animal weighs something."` mass limit.
 */
export function declareMyriapodBuildPart(
  input: AutoMovieArchetypeMyriapod.IPartParams & {
    readonly build: Partial<AutoMovieArchetypeMyriapod.IBuild>;
    readonly colors?: Readonly<Partial<Record<AutoMovieArchetypeMyriapod.Colored, string>>>;
  },
): IAutoMoviePartAssembly {
  const made: AutoMovieArchetypeMyriapod.IBuild = {
    ...MYRIAPOD_BUILD,
    ...input.build,
    ...(input.segments !== undefined ? { segments: input.segments } : {}),
    ...(input.bend !== undefined ? { bend: Number(input.bend) } : {}),
  };
  const colors = { ...MYRIAPOD_COLORS, ...input.colors };
  const material = input.material ?? "chitin";
  const length: PartMeasure = input.length ?? 0.18;
  const massKg: PartMeasure = input.massKg ?? 0.04;
  const segLen: PartMeasure = AutoMovieArchetypeMeasure.ratio(length, made.segments);
  const segR = scaled(made.radius, segLen);
  const segY = scaled(made.height, segLen);
  const negSegLen = scaled(-1, segLen);

  const leaves: Record<string, Omit<IAutoMoviePartLeaf, "type">> = {};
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

  const joins: Record<string, Join> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};
  const pairs: (readonly [string, string])[] = [];

  for (let i = 1; i <= made.segments; i += 1) {
    const key = `body${i}`;
    leaves[key] = {
      element: {
        shape: {
          type: "strut",
          radius: segR,
          from: { part: null, offset: { x: 0, y: 0, z: AutoMovieArchetypeMeasure.product([-1, made.radius, segLen]) } },
          to: { part: null, offset: { x: 0, y: 0, z: scaled(AutoMovieArchetypeMeasure.difference(made.radius, 1), segLen) } },
          round: true,
        },
        material,
        color: colors.body,
        weight: { type: "allocated", share: AutoMovieArchetypeMeasure.ratio(0.7, made.segments) },
      },
      ports: {},
      ...(i === 1 && input.drawing !== undefined ? { drawing: input.drawing } : {}),
    };
    if (i === 1) {
      addPort("root", "body1_from", AutoMovieArchetypeLocalFrame.quaternion([0, segY, 0], IDENTITY_Q), "support");
      addPort("body1", "base", AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base");
      joins.body1Mount = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "body1_from"),
        AutoMovieArchetypePart.ref("body1", "base"),
      );
    } else {
      const prev = `body${i - 1}`;
      const j = `segment${i}`;
      addPort(prev, `${j}_from`, AutoMovieArchetypeLocalFrame.facing([0, 0, negSegLen], [0, 1, 0], [0, 0, -1]), "support");
      addPort(key, "base", AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [0, 0, -1]), "base");
      joins[j] = AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref(prev, `${j}_from`),
        AutoMovieArchetypePart.ref(key, "base"),
        [-made.bend, made.bend],
      );
      controls[j] = { joint: j };
    }
  }

  const addLimb = (
    ownerBody: string,
    ownerYOffset: number,
    idBase: string,
    pts: readonly (readonly [number, number, number])[],
    rShare: number,
    jointsCfg: readonly { readonly flexion?: Bind<IAutoMovieRigRange>; readonly abduction?: Bind<IAutoMovieRigRange>; readonly twist?: Bind<IAutoMovieRigRange> }[],
    isFoot: boolean,
  ): void => {
    const r0 = pts[0]!;
    const tip = pts.at(-1)!;
    const lx: PartMeasure = AutoMovieArchetypeMeasure.difference(r0[2], tip[2]);
    const lz: PartMeasure = AutoMovieArchetypeMeasure.difference(tip[0], r0[0]);
    for (const [side, sign] of SIDES) {
      const id = `${side}${idBase}`;
      const lateral = r0[2] === tip[2] && tip[0] === r0[0]
        ? { x: -1, y: 0, z: 0 }
        : unit([lx, 0, AutoMovieArchetypeMeasure.product([sign, lz])]);
      let prevUse = ownerBody;
      let prevPt: readonly [number, number, number] = [0, ownerYOffset, 0];
      for (let b = 0; b < pts.length - 1; b += 1) {
        const p0 = pts[b]!;
        const p1 = pts[b + 1]!;
        const isLast = b === pts.length - 2;
        const boneKey = `${id}${!isFoot && pts.length === 2 ? "" : `Bone${b + 1}`}`;
        const joinKey = `${id}Joint${b + 1}`;
        const lim = jointsCfg[b] ?? {};
        const rel = [
          AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.difference(p0[0], prevPt[0]), segLen]),
          scaled(AutoMovieArchetypeMeasure.difference(p0[1], prevPt[1]), segLen),
          scaled(AutoMovieArchetypeMeasure.difference(p0[2], prevPt[2]), segLen),
        ] as const;
        const vec = [
          AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.difference(p1[0], p0[0]), segLen]),
          scaled(AutoMovieArchetypeMeasure.difference(p1[1], p0[1]), segLen),
          scaled(AutoMovieArchetypeMeasure.difference(p1[2], p0[2]), segLen),
        ] as const;
        addPort(prevUse, `${joinKey}_from`, AutoMovieArchetypeLocalFrame.quaternion(rel, IDENTITY_Q), "support");
        addPort(boneKey, "base", AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base");
        leaves[boneKey] = {
          element: {
            shape: {
              type: "strut",
              radius: scaled(rShare, segLen),
              from: { part: null, offset: { x: 0, y: 0, z: 0 } },
              to: { part: null, offset: { x: vec[0], y: vec[1], z: vec[2] } },
              ...(isFoot && isLast ? { rim: "to" as const } : { round: true }),
            },
            material,
            color: colors.limbs,
            weight: { type: "allocated", share: AutoMovieArchetypeMeasure.ratio(0.3, AutoMovieArchetypeMeasure.product([made.segments, 4])) },
          },
          ports: {},
          ...(isFoot && isLast
            ? {
                sites: {
                  foot: {
                    frame: AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q),
                    project: AutoMovieArchetypeLocalFrame.projectFarthest([0, -1, 0]),
                    surface: { type: "round", radius: scaled(rShare, segLen) },
                    holds: { turnY: { type: "open" } },
                  },
                },
              }
            : {}),
        };
        joins[joinKey] = AutoMovieArchetypePart.ball(
          AutoMovieArchetypePart.ref(prevUse, `${joinKey}_from`),
          AutoMovieArchetypePart.ref(boneKey, "base"),
          {
            axis: unit([
              AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.difference(p1[0], p0[0])]),
              AutoMovieArchetypeMeasure.difference(p1[1], p0[1]),
              AutoMovieArchetypeMeasure.difference(p1[2], p0[2]),
            ]),
            side: lateral,
            x: rangeFreedom(lim.flexion, false),
            y: rangeFreedom(lim.abduction, sign < 0),
            twist: rangeFreedom(lim.twist, sign < 0),
          },
        );
        controls[joinKey] = { joint: joinKey, axis: "x" };
        if (isFoot && isLast) sites[id] = AutoMovieArchetypePart.ref(boneKey, "foot");
        prevUse = boneKey;
        prevPt = p0;
      }
      if (sign > 0) {
        for (let b = 0; b < pts.length - 1; b += 1) {
          pairs.push([`left${idBase}Joint${b + 1}`, `right${idBase}Joint${b + 1}`]);
        }
        if (isFoot) pairs.push([`left${idBase}`, `right${idBase}`]);
      }
    }
  };

  addLimb("body1", made.height, "Feeler", made.feeler, made.feelerRadius, made.feelerJoints, false);
  for (let bodyIndex = made.legless + 1; bodyIndex <= made.segments; bodyIndex += 1) {
    const row = bodyIndex - made.legless;
    addLimb(`body${bodyIndex}`, made.height, `Leg${row}`, made.leg, made.legRadius, made.legJoints, true);
  }

  const rootPorts: Record<string, ReturnType<typeof AutoMovieArchetypeLocalFrame.port>> = {
    base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base"),
    ...(extraPorts.get("root") ?? {}),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(rootPorts)),
  };
  for (const [key, leaf] of Object.entries(leaves)) {
    uses[key] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({ ...leaf, ports: { ...leaf.ports, ...(extraPorts.get(key) ?? {}) } }),
    );
  }

  return AutoMovieArchetypePart.assemble({
    draw: {
      family: "myriapod",
      units: { length: "m", mass: "kg" },
      fixed: {
        ...(typeof length === "number" ? { length } : {}),
        ...(typeof massKg === "number" ? { mass: massKg } : {}),
      },
      limits: {
        length: AutoMovieArchetypeDraw.limitPositive("m", "The body is long."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "The animal weighs something."),
      },
    },
    base: "root",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    controls,
    ...(Object.keys(sites).length > 0 ? { sites } : {}),
    ...(pairs.length > 0 ? { rig: { symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across: "x", pairs })] } } : {}),
    totalKg: massKg,
  });
}
