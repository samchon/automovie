import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBall,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeSquid } from "../../../../templates/animals/AutoMovieArchetypeSquid";
import { AutoMovieArchetypeLocalFrame } from "../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { SQUID_BUILD } from "../squid-geometry/SQUID_BUILD";
import { SQUID_COLORS } from "../squid-geometry/SQUID_COLORS";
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
const diff = (a: PartMeasure, b: PartMeasure): PartMeasure =>
  AutoMovieArchetypeMeasure.difference(a, b);
const add = (a: PartMeasure, b: PartMeasure): PartMeasure =>
  AutoMovieArchetypeMeasure.sum([a, b]);
const neg = (v: PartMeasure): PartMeasure => AutoMovieArchetypeMeasure.product([-1, v]);

/**
 * Pure two-layer builder preserving all authored `IBuild` squid geometry:
 * `mantle` tube with `contraction`, bowed loft fins (`leftFin`/`rightFin`),
 * `head`, `leftEye`/`rightEye`, `funnel`, multi-link arms (`limb{n}Link{k}`)
 * and multi-link tentacles (`leftLimbLink{k}`/`rightLimbLink{k}`).
 */
export function declareSquidBuildPart(
  input: AutoMovieArchetypeSquid.IPartParams & {
    readonly build: Partial<AutoMovieArchetypeSquid.IBuild>;
  },
): IAutoMoviePartAssembly {
  const made: AutoMovieArchetypeSquid.IBuild = {
    ...SQUID_BUILD,
    ...input.build,
    ...(input.arms !== undefined ? { arms: input.arms } : {}),
    ...(input.finRoot !== undefined ? { finRoot: Number(input.finRoot) } : {}),
    ...(input.finBeat !== undefined ? { finBeat: Number(input.finBeat) } : {}),
  };
  const colors = { ...SQUID_COLORS, ...input.colors };
  const material = input.material ?? "skin";
  const mantleLength: PartMeasure = input.mantleLength ?? 0.3;
  const mantleDiameter: PartMeasure = input.mantleDiameter ?? 0.08;
  const finSpan: PartMeasure = input.finSpan ?? 0.14;
  const armLength: PartMeasure = input.armLength ?? 0.18;
  const tentacleLength: PartMeasure = input.tentacleLength ?? 0.32;
  const massKg: PartMeasure = input.massKg ?? 0.45;

  const share = (f: PartMeasure): PartMeasure => scaled(f, mantleDiameter);
  const along = (f: PartMeasure): PartMeasure => scaled(f, mantleLength);
  const ratio = (a: PartMeasure, b: PartMeasure): PartMeasure => AutoMovieArchetypeMeasure.ratio(a, b);
  const mantleShape = (widthFactor: PartMeasure): Bind<IAutoMoviePartLeaf.Shape> => ({
    type: "tube",
    stations: made.mantle.map(([place, r]) => ({
      y: along(place),
      outer: AutoMovieArchetypeMeasure.product([0.5, r, widthFactor, mantleDiameter]),
    })),
  });
  const mouthZ = neg(share(add(made.headBack, scaled(made.mouth, made.headRadius))));

  const rootPorts: Record<string, ReturnType<typeof AutoMovieArchetypeLocalFrame.port>> = {
    base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base"),
    mantleMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 90 }]), "support"),
    headMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, share(-made.headBack)], IDENTITY_Q), "support"),
    funnelMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "support"),
    ...Object.fromEntries(
      SIDES.flatMap(([side, x]) => [
        [
          `${side}Fin_from`,
          AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, x], [x, 0, 0]), "support"),
        ],
        [
          `${side}EyeMount`,
          AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([x, made.eyeOut, mantleDiameter]), 0, neg(share(made.headBack))], IDENTITY_Q), "support"),
        ],
      ]),
    ),
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    mantle: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: mantleShape(1), material, color: colors.body, weight: { type: "allocated", share: 0.48 } },
        ports: { base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base") },
        form: {
          control: "contraction",
          follows: { solid: true, ports: true, mass: "kept" },
          rows: [{ at: 0 }, { at: 1, shape: mantleShape(1 - made.jet) }],
        },
        ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
      }),
    ),
    head: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "sphere", radius: share(made.headRadius) }, material, color: colors.body, weight: { type: "allocated", share: 0.14 } },
        ports: { base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base") },
      }),
    ),
    funnel: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "strut",
            radius: share(made.funnelRadius),
            from: { part: null, offset: { x: 0, y: share(made.funnelRoot[0]), z: share(made.funnelRoot[1]) } },
            to: { part: null, offset: { x: 0, y: share(made.funnelMouth[0]), z: share(made.funnelMouth[1]) } },
            round: true,
          },
          material,
          color: colors.body,
          weight: { type: "allocated", share: 0.04 },
        },
        ports: { base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base") },
      }),
    ),
  };

  const joins: Record<string, Join> = {
    mantleMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "mantleMount"), AutoMovieArchetypePart.ref("mantle", "base")),
    headMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
    funnelMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "funnelMount"), AutoMovieArchetypePart.ref("funnel", "base")),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    contraction: AutoMovieArchetypePart.ref("mantle", "contraction"),
  };

  for (const [side, x] of SIDES) {
    uses[`${side}Eye`] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "sphere", radius: share(made.eyeRadius) }, material, color: colors.eyes, weight: { type: "allocated", share: 0.01 } },
        ports: { base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base") },
      }),
    );
    joins[`${side}EyeMount`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", `${side}EyeMount`),
      AutoMovieArchetypePart.ref(`${side}Eye`, "base"),
    );

    const finKey = `${side}Fin`;
    const halfThick: PartMeasure = scaled(0.5, made.finThickness);
    const outerX = AutoMovieArchetypeMeasure.product([0.5, x, finSpan]);
    const finNear = diff(along(made.finWidest), share(halfThick));
    const finFar = add(along(made.finWidest), share(halfThick));
    uses[finKey] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "loft",
            outer: [
              [0, along(made.finRoot), mantleLength] as const,
              [outerX, finNear, finFar] as const,
            ].map(([out, near, far]) =>
              ([
                [near, -0.5],
                [far, -0.5],
                [far, 0.5],
                [near, 0.5],
              ] as const).map(([z, up]) => ({
                x: out,
                y: AutoMovieArchetypeMeasure.product([up, made.finThickness, mantleDiameter]),
                z,
              })),
            ),
          },
          material,
          color: colors.body,
          weight: { type: "allocated", share: 0.05 },
        },
        ports: {
          base: AutoMovieArchetypeLocalFrame.port(
            AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, x], [x, 0, 0]),
            "base",
          ),
        },
      }),
    );
    joins[finKey] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", `${finKey}_from`),
      AutoMovieArchetypePart.ref(finKey, "base"),
      [-made.finBeat, made.finBeat],
    );
    controls[finKey] = { joint: finKey };
  }

  const addLimbChain = (
    partBase: string,
    jointBase: string,
    deg: PartMeasure,
    links: number,
    rFactor: number,
    rootOut: number,
    tipOut: number,
    length: PartMeasure,
  ): void => {
    const c = AutoMovieArchetypeMeasure.cos(deg);
    const s = AutoMovieArchetypeMeasure.sin(deg);
    const pt = (t: PartMeasure): readonly [PartMeasure, PartMeasure, PartMeasure] => {
      const radial = share(add(scaled(diff(1, t), rootOut), scaled(t, tipOut)));
      return [
        AutoMovieArchetypeMeasure.product([radial, c]),
        AutoMovieArchetypeMeasure.product([radial, s]),
        diff(mouthZ, scaled(t, length)),
      ];
    };
    let parentUse = "root";
    let parentPos: readonly [PartMeasure, PartMeasure, PartMeasure] = [0, 0, 0];
    for (let k = 1; k <= links; k += 1) {
      const partKey = k === 1 ? partBase : `${partBase}Link${k}`;
      const jointKey = k === 1 ? jointBase : `${jointBase}Link${k}`;
      const p0 = pt(ratio(k - 1, links));
      const p1 = pt(ratio(k, links));
      const rel = [diff(p0[0], parentPos[0]), diff(p0[1], parentPos[1]), diff(p0[2], parentPos[2])] as const;
      const vec = [diff(p1[0], p0[0]), diff(p1[1], p0[1]), diff(p1[2], p0[2])] as const;
      if (parentUse === "root") {
        rootPorts[`${jointKey}_from`] = AutoMovieArchetypeLocalFrame.port(
          AutoMovieArchetypeLocalFrame.quaternion(rel, IDENTITY_Q),
          "support",
        );
      } else {
        const prev = uses[parentUse]!.part as IAutoMoviePartLeaf;
        uses[parentUse] = AutoMovieArchetypePart.use({
          ...prev,
          ports: {
            ...prev.ports,
            [`${jointKey}_from`]: AutoMovieArchetypeLocalFrame.port(
              AutoMovieArchetypeLocalFrame.quaternion(rel, IDENTITY_Q),
              "support",
            ),
          },
        });
      }
      uses[partKey] = AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: {
              type: "strut",
              radius: share(rFactor),
              from: { part: null, offset: { x: 0, y: 0, z: 0 } },
              to: { part: null, offset: { x: vec[0], y: vec[1], z: vec[2] } },
              round: true,
            },
            material,
            color: colors.limbs,
            weight: { type: "allocated", share: ratio(0.22, AutoMovieArchetypeMeasure.product([add(made.arms, 2), links])) },
          },
          ports: {
            base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base"),
          },
        }),
      );
      joins[jointKey] = AutoMovieArchetypePart.ball(
        AutoMovieArchetypePart.ref(parentUse, `${jointKey}_from`),
        AutoMovieArchetypePart.ref(partKey, "base"),
        {
          axis: { x: 0, y: 0, z: -1 },
          side: { x: neg(s), y: c, z: 0 },
          x: { range: null, rest: 0 },
          y: { range: null, rest: 0 },
          twist: { range: null, rest: 0 },
        },
      );
      controls[jointKey] = { joint: jointKey, axis: "x" };
      parentUse = partKey;
      parentPos = p0;
    }
  };

  for (let i = 0; i < made.arms; i += 1) {
    addLimbChain(
      `limb${i + 1}`,
      `arm${i + 1}`,
      AutoMovieArchetypeMeasure.product([i, ratio(360, made.arms)]),
      made.armLinks,
      made.armRadius,
      made.armRoot,
      made.armSpread,
      armLength,
    );
  }
  SIDES.forEach(([side], idx) => {
    addLimbChain(
      `${side}Limb`,
      `${side}Tentacle`,
      AutoMovieArchetypeMeasure.product([idx, 180]),
      made.tentacleLinks,
      made.tentacleRadius,
      made.tentacleRoot,
      made.tentacleSpread,
      tentacleLength,
    );
  });

  uses.root = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(rootPorts));
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    controls,
    rig: { channels: [{ id: "contraction", unit: "share", range: { least: 0, most: 1 }, rest: 0 }] },
    bends: SIDES.map(([side, x]) => ({
      form: "free" as const,
      part: `${side}Fin`,
      bend: {
        id: `${side}FinBow`,
        about: { x: 0, y: 0, z: -x },
        turn: made.finBow,
        longest: scaled(0.125, finSpan),
        halvings: 2,
        held: "first" as const,
        by: { coordinate: { of: `${side}Fin` }, full: made.finBeat },
      },
    })),
    totalKg: massKg,
  });
}
