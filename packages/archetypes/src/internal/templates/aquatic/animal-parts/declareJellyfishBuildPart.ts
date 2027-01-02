import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBall,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
  IAutoMovieRigCoupling,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeJellyfish } from "../../../../templates/animals/AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypeLocalFrame } from "../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { JELLYFISH_BUILD } from "../jellyfish-geometry/JELLYFISH_BUILD";
import { JELLYFISH_COLORS } from "../jellyfish-geometry/JELLYFISH_COLORS";
import type { PartMeasure } from "./PartMeasure";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, string>;
type Join = IAutoMoviePartFixed | IAutoMoviePartAxis | IAutoMoviePartBall;

const IDENTITY_Q: readonly [number, number, number, number] = [0, 0, 0, 1];
const scaled = (f: PartMeasure, v: PartMeasure): PartMeasure =>
  f === 0 ? 0 : AutoMovieArchetypeMeasure.product([f, v]);
const diff = (a: PartMeasure, b: PartMeasure): PartMeasure =>
  AutoMovieArchetypeMeasure.difference(a, b);
const add = (a: PartMeasure, b: PartMeasure): PartMeasure =>
  AutoMovieArchetypeMeasure.sum([a, b]);
const neg = (v: PartMeasure): PartMeasure =>
  v === 0 ? 0 : typeof v === "number" ? -v : AutoMovieArchetypeMeasure.product([-1, v]);
const ratio = (a: PartMeasure, b: PartMeasure): PartMeasure =>
  AutoMovieArchetypeMeasure.ratio(a, b);
const degStep = (index: number, count: number): PartMeasure =>
  index === 0 ? 0 : AutoMovieArchetypeMeasure.product([index, AutoMovieArchetypeMeasure.ratio(360, count)]);
const cosDeg = (deg: PartMeasure): PartMeasure =>
  deg === 0 ? 1 : deg === 90 ? 0 : deg === 180 ? -1 : deg === 270 ? 0 : AutoMovieArchetypeMeasure.cos(deg);
const sinDeg = (deg: PartMeasure): PartMeasure =>
  deg === 0 ? 0 : deg === 90 ? 1 : deg === 180 ? 0 : deg === 270 ? -1 : AutoMovieArchetypeMeasure.sin(deg);

/**
 * Pure two-layer builder preserving all authored `IBuild` geometry, radial
 * `margin{n}` sliders coupled to `contraction`, `thread{n}` / `thread{n}Link{k}`
 * tentacle chains, `mouthArm{n}` chains, and dome hollowness constraint.
 */
export function declareJellyfishBuildPart(
  input: AutoMovieArchetypeJellyfish.IPartParams & {
    readonly build: Partial<AutoMovieArchetypeJellyfish.IBuild>;
  },
): IAutoMoviePartAssembly {
  const made: AutoMovieArchetypeJellyfish.IBuild = {
    ...JELLYFISH_BUILD,
    ...input.build,
    ...(input.pulse !== undefined ? { pulse: Number(input.pulse) } : {}),
    ...(input.tentacles !== undefined ? { tentacles: input.tentacles } : {}),
    ...(input.tentacleLinks !== undefined ? { tentacleLinks: input.tentacleLinks } : {}),
    ...(input.arms !== undefined ? { arms: input.arms } : {}),
    ...(input.armLinks !== undefined ? { armLinks: input.armLinks } : {}),
  };
  const colors = { ...JELLYFISH_COLORS, ...input.colors };
  const material = input.material ?? "skin";
  const bellDiameter: PartMeasure = input.bellDiameter ?? 0.2;
  const bellHeight: PartMeasure = input.bellHeight ?? 0.12;
  const bellWall: PartMeasure = input.bellWall ?? 0.012;
  const tentacleLength: PartMeasure = input.tentacleLength ?? 0.45;
  const massKg: PartMeasure = input.massKg ?? 0.35;

  const radius = scaled(0.5, bellDiameter);
  const margin = diff(radius, scaled(0.5, bellWall));
  const inward = scaled(made.pulse, margin);

  const bellShape = (out: PartMeasure, height: PartMeasure): Bind<IAutoMoviePartLeaf.Shape> => ({
    type: "dome",
    radii: { x: out, y: height, z: out },
    wall: bellWall,
    latitude: { from: 0, to: 90 },
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    root: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame({
        base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base"),
        bellMount: AutoMovieArchetypeLocalFrame.port(
          AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 90 }]),
          "support",
        ),
        ...Object.fromEntries(
          Array.from({ length: made.tentacles }, (_, idx) => {
            const deg = degStep(idx, made.tentacles);
            const c = AutoMovieArchetypeMeasure.cos(deg);
            const s = AutoMovieArchetypeMeasure.sin(deg);
            const n = idx + 1;
            return [
              `margin${n}_from`,
              AutoMovieArchetypeLocalFrame.port(
                AutoMovieArchetypeLocalFrame.facing([scaled(c, margin), scaled(s, margin), 0], [neg(c), neg(s), 0], [0, 0, 1]),
                "support",
              ),
            ];
          }),
        ),
        ...Object.fromEntries(
          Array.from({ length: made.arms }, (_, idx) => {
            const deg = degStep(idx, made.arms);
            const c = AutoMovieArchetypeMeasure.cos(deg);
            const s = AutoMovieArchetypeMeasure.sin(deg);
            const n = idx + 1;
            return [
              `arm${n}_from`,
              AutoMovieArchetypeLocalFrame.port(
                AutoMovieArchetypeLocalFrame.quaternion(
                  [
                    scaled(c, scaled(made.armRoot, radius)),
                    scaled(s, scaled(made.armRoot, radius)),
                    scaled(made.armHeight, bellHeight),
                  ],
                  IDENTITY_Q,
                ),
                "support",
              ),
            ];
          }),
        ),
      }),
    ),
    bell: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: bellShape(radius, bellHeight),
          material,
          color: colors.bell,
          opacity: made.opacity,
          weight: { type: "allocated", share: 0.65 },
        },
        ports: {
          base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base"),
        },
        form: {
          control: "contraction",
          follows: { solid: true, ports: true, mass: "kept" },
          rows: [
            { at: 0 },
            { at: 1, shape: bellShape(diff(radius, inward), scaled(made.rise, bellHeight)) },
          ],
        },
        ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
      }),
    ),
  };

  const joins: Record<string, Join> = {
    bellMount: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "bellMount"),
      AutoMovieArchetypePart.ref("bell", "base"),
    ),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    contraction: AutoMovieArchetypePart.ref("bell", "contraction"),
  };
  const couplings: Bind<IAutoMovieRigCoupling>[] = [];

  const addRadialChain = (
    prefix: "thread" | "mouthArm",
    jointPrefix: "tentacle" | "arm",
    count: number,
    links: number,
    rFactor: number,
    rootOut: PartMeasure,
    rootZ: PartMeasure,
    tipOut: PartMeasure,
    tipZ: PartMeasure,
    color: string,
    withMargin: boolean,
  ): void => {
    const rad = scaled(rFactor, bellWall);
    const pt = (
      t: PartMeasure,
      c: PartMeasure,
      s: PartMeasure,
    ): readonly [PartMeasure, PartMeasure, PartMeasure] => [
      add(scaled(c, scaled(diff(1, t), rootOut)), scaled(c, scaled(t, tipOut))),
      add(scaled(s, scaled(diff(1, t), rootOut)), scaled(s, scaled(t, tipOut))),
      add(scaled(diff(1, t), rootZ), scaled(t, tipZ)),
    ];
    for (let i = 0; i < count; i += 1) {
      const n = i + 1;
      const deg = degStep(i, count);
      const c = cosDeg(deg);
      const s = sinDeg(deg);
      let parentUse = "root";
      let parentPort = `${jointPrefix}${n}_from`;
      let parentPos: readonly [PartMeasure, PartMeasure, PartMeasure] = pt(0, c, s);
      if (withMargin) {
        const marginKey = `margin${n}`;
        uses[marginKey] = AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "base"),
            socket: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q), "support"),
          }),
        );
        joins[marginKey] = AutoMovieArchetypePart.slide(
          AutoMovieArchetypePart.ref("root", `${marginKey}_from`),
          AutoMovieArchetypePart.ref(marginKey, "base"),
          [0, inward],
          { drive: "follower" },
        );
        couplings.push({
          type: "table",
          id: `${marginKey}#contraction`,
          leader: { of: "contraction" },
          follower: { of: marginKey },
          rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: inward }],
        });
        parentUse = marginKey;
        parentPort = "socket";
        parentPos = pt(0, c, s);
      }

      for (let k = 1; k <= links; k += 1) {
        const partKey = k === 1 ? `${prefix}${n}` : `${prefix}${n}Link${k}`;
        const jointKey = k === 1 ? `${jointPrefix}${n}` : `${jointPrefix}${n}Link${k}`;
        const t0 = ratio(k - 1, links);
        const t1 = ratio(k, links);
        const p0 = pt(t0, c, s);
        const p1 = pt(t1, c, s);
        const relStart = [diff(p0[0], parentPos[0]), diff(p0[1], parentPos[1]), diff(p0[2], parentPos[2])] as const;
        const linkVec = [diff(p1[0], p0[0]), diff(p1[1], p0[1]), diff(p1[2], p0[2])] as const;
        // Matches declareRadialLimbs: lateral = (sin(deg), -cos(deg), 0) so +flexion swings outward.
        const radialSide: Bind<IAutoMovieVector3> = { x: s, y: neg(c), z: 0 };
        const boneAxis: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
        const isMarginRoot = k === 1 && withMargin;
        const isRootArm = k === 1 && !withMargin;
        if (!isMarginRoot && !isRootArm) {
          const prev = uses[parentUse]!.part as IAutoMoviePartLeaf;
          uses[parentUse] = AutoMovieArchetypePart.use({
            ...prev,
            ports: {
              ...prev.ports,
              [`${jointKey}_from`]: AutoMovieArchetypeLocalFrame.port(
                AutoMovieArchetypeLocalFrame.quaternion(relStart, IDENTITY_Q),
                "support",
              ),
            },
          });
          parentPort = `${jointKey}_from`;
        }
        uses[partKey] = AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.leaf({
            element: {
              shape: {
                type: "strut",
                radius: rad,
                from: { part: null, offset: { x: 0, y: 0, z: 0 } },
                to: { part: null, offset: { x: linkVec[0], y: linkVec[1], z: linkVec[2] } },
                round: true,
              },
              material,
              color,
              weight: { type: "allocated", share: ratio(0.2, AutoMovieArchetypeMeasure.product([count, links])) },
            },
            ports: {
              // Match margin{n}_from orientation so thread{n} stays in world axes (trailing along -Z).
              base: AutoMovieArchetypeLocalFrame.port(
                isMarginRoot
                  ? AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [neg(c), neg(s), 0], [0, 0, 1])
                  : AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY_Q),
                "base",
              ),
            },
          }),
        );
        joins[jointKey] = AutoMovieArchetypePart.ball(
          AutoMovieArchetypePart.ref(parentUse, parentPort),
          AutoMovieArchetypePart.ref(partKey, "base"),
          {
            // In margin slider frame (eX=[0,0,1], eY=[-c,-s,0], eZ=[s,-c,0]):
            // world -Z = -eX and world lateral (s,-c,0) = +eZ.
            axis: isMarginRoot ? { x: -1, y: 0, z: 0 } : boneAxis,
            side: isMarginRoot ? { x: 0, y: 0, z: 1 } : radialSide,
            x: { range: null, rest: 0 },
            y: { range: null, rest: 0 },
            twist: { range: null, rest: 0 },
          },
        );
        controls[jointKey] = { joint: jointKey, axis: "x" };
        parentUse = partKey;
        parentPos = p0;
      }
    }
  };

  addRadialChain(
    "thread",
    "tentacle",
    made.tentacles,
    made.tentacleLinks,
    made.tentacleRadius,
    margin,
    0,
    scaled(made.tentacleSpread, radius),
    scaled(-1, tentacleLength),
    colors.tentacles,
    true,
  );
  addRadialChain(
    "mouthArm",
    "arm",
    made.arms,
    made.armLinks,
    made.armRadius,
    scaled(made.armRoot, radius),
    scaled(made.armHeight, bellHeight),
    scaled(made.armSpread, radius),
    scaled(-made.armLength, tentacleLength),
    colors.arms,
    false,
  );

  return AutoMovieArchetypePart.assemble({
    draw: {
      family: "jellyfish",
      units: {
        bellDiameter: "m",
        bellHeight: "m",
        bellWall: "m",
        tentacleLength: "m",
        mass: "kg",
      },
      fixed: {
        ...(typeof bellDiameter === "number" ? { bellDiameter } : {}),
        ...(typeof bellHeight === "number" ? { bellHeight } : {}),
        ...(typeof bellWall === "number" ? { bellWall } : {}),
        ...(typeof tentacleLength === "number" ? { tentacleLength } : {}),
        ...(typeof massKg === "number" ? { mass: massKg } : {}),
      },
      constraints: [
        { terms: { bellHeight: 1, bellWall: -1 }, minimum: 0, reason: "The bell is hollow under its top." },
        { terms: { bellDiameter: 0.5, bellWall: -1 }, minimum: 0, reason: "The bell is hollow inside its margin." },
      ],
    },
    base: "root",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    controls,
    rig: {
      channels: [{ id: "contraction", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
      couplings,
    },
    totalKg: massKg,
  });
}
