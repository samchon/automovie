import { RITUAL_PROPS_REFERENCE } from "./RITUAL_PROPS_REFERENCE";
import { RITUAL_PROPS_BUILDS } from "./RITUAL_PROPS_BUILDS";
import { RITUAL_PROPS_COLORS } from "./RITUAL_PROPS_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeRitualProps } from "../../../templates/props/AutoMovieArchetypeRitualProps";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

const FILLING_KG_PER_M3: number = 128;
const PILE_KG_PER_M3: number = 162;
const PASTE_KG_PER_M3: number = 330;
const BRONZE_KG_PER_M3: number = 8700;
const FIGURE = { thick: 0.1, over: 0.05 } as const;
const FOOT_COUNT: number = 3;

function matterOf(
  kind: AutoMovieArchetypeMatter.Kind,
  allocated: boolean,
  color: string,
  density?: number,
) {
  if (allocated) return { ...AutoMovieArchetypeMatter.shared(kind), color };
  if (density !== undefined) return { material: kind, color, weight: { type: "density" as const, kgPerM3: density } };
  return { ...AutoMovieArchetypeMatter.weighed(kind), color };
}

function turnedLeaf(
  matter: AutoMovieArchetypeTurned.ISolidInput["matter"],
  stations: readonly AutoMovieArchetypeTurned.IStation[],
  sites?: IAutoMoviePartLeaf["sites"],
): IAutoMoviePartLeaf {
  const [first, second, ...rest] = stations;
  const base: IAutoMoviePartLeaf =
    first !== undefined && second !== undefined
      ? AutoMovieArchetypeTurned.solid({ matter, stations: [first, second, ...rest] })
      : AutoMovieArchetypePart.leaf({
          element: {
            ...matter,
            shape: {
              type: "tube",
              stations: stations.map(({ y, radius, bore }) => ({
                y,
                outer: radius,
                ...(bore !== undefined ? { inner: bore } : {}),
              })),
            },
          },
          ports: {
            base: {
              frame: { type: "turns", xyz: [0, first?.y ?? 0, 0], turns: [] },
              accepts: "both",
            },
          },
        });
  return sites === undefined ? base : { ...base, sites };
}

function site(
  xyz: readonly [Measure, Measure, Measure],
  out: readonly [number, number, number],
  along: readonly [number, number, number],
  surface: Surface["surface"],
  material: string,
): Surface {
  return { frame: { type: "facing", xyz, out, along }, surface, material };
}

/** Declare a meditation cushion, prayer mat, incense stick or incense burner on the origin. */
export function declareRitualPropsPart(
  params: AutoMovieArchetypeRitualProps.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeRitualProps.REFERENCE = RITUAL_PROPS_REFERENCE;
  const builds: typeof AutoMovieArchetypeRitualProps.BUILDS = RITUAL_PROPS_BUILDS;
  const defaultColors: typeof AutoMovieArchetypeRitualProps.COLORS = RITUAL_PROPS_COLORS;
  const colors = { ...defaultColors, ...params.colors };

  if (params.kind === "prayerMat") {
    const ref = reference.prayerMat;
    const build = { ...builds.prayerMat, ...params.build };
    const width: Measure = params.width ?? ref.width;
    const length: Measure = params.length ?? ref.length;
    const thickness: Measure = params.thickness ?? ref.thickness;
    const half: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
    const zoneW: Measure = params.zoneWidth ?? ref.zoneWidth;
    const zoneD: Measure = params.zoneDepth ?? ref.zoneDepth;
    const authored: boolean =
      params.width !== undefined ||
      params.length !== undefined ||
      params.thickness !== undefined ||
      params.build !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const pile = matterOf("fabric", allocated, colors.mat, PILE_KG_PER_M3);
    const matLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({ matter: pile, width, height: thickness, depth: length }),
      sites: {
        top: site([0, AutoMovieArchetypeMeasure.product([0.5, thickness]), 0], [0, 1, 0], [1, 0, 0], { type: "rectangle", width, depth: length }, "fabric"),
        kneeZone: site([0, AutoMovieArchetypeMeasure.product([0.5, thickness]), AutoMovieArchetypeMeasure.difference(params.kneeDistance ?? ref.kneeDistance, half)], [0, 1, 0], [1, 0, 0], { type: "rectangle", width: zoneW, depth: zoneD }, "fabric"),
        palmZone: site([0, AutoMovieArchetypeMeasure.product([0.5, thickness]), AutoMovieArchetypeMeasure.difference(params.palmDistance ?? ref.palmDistance, half)], [0, 1, 0], [1, 0, 0], { type: "rectangle", width: zoneW, depth: zoneD }, "fabric"),
        foreheadZone: site([0, AutoMovieArchetypeMeasure.product([0.5, thickness]), AutoMovieArchetypeMeasure.difference(params.foreheadDistance ?? ref.foreheadDistance, half)], [0, 1, 0], [1, 0, 0], { type: "rectangle", width: zoneW, depth: zoneD }, "fabric"),
      },
    };
    const inset = (share: number) => {
      const x: Measure = AutoMovieArchetypeMeasure.product([
        AutoMovieArchetypeMeasure.difference(0.5, share),
        width,
      ]);
      const y: Measure = AutoMovieArchetypeMeasure.difference(half, AutoMovieArchetypeMeasure.product([share, width]));
      const nx: Measure = AutoMovieArchetypeMeasure.product([-1, x]);
      const ny: Measure = AutoMovieArchetypeMeasure.product([-1, y]);
      return [{ x: nx, y: ny }, { x, y: ny }, { x, y }, { x: nx, y }];
    };
    const figThick: Measure = AutoMovieArchetypeMeasure.product([FIGURE.thick, thickness]);
    const borderLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
      element: {
        weight: { type: "drawing" },
        color: colors.border,
        material: "fabric",
        shape: {
          type: "extrusion",
          outer: inset(build.border.from),
          holes: [inset(build.border.to)],
          depth: figThick,
        },
      },
      ports: { base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, -1], along: [1, 0, 0] } } },
    });
    const archLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
      element: {
        weight: { type: "drawing" },
        color: colors.arch,
        material: "fabric",
        shape: {
          type: "extrusion",
          outer: build.arch
            .map(({ across, along }) => ({
              x: AutoMovieArchetypeMeasure.product([across, width]),
              y: AutoMovieArchetypeMeasure.product([-along, length]),
            }))
            .reverse(),
          depth: figThick,
        },
      },
      ports: { base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, -1], along: [1, 0, 0] } } },
    });
    const fringeThick: Measure = AutoMovieArchetypeMeasure.product([build.tassels.thickness, thickness]);
    const fringeLen: Measure = AutoMovieArchetypeMeasure.product([build.tassels.length, length]);
    const tasselRoot: Measure = AutoMovieArchetypeMeasure.product([build.tassels.root, fringeLen]);
    const tasselCount: number = build.tassels.count;
    const validTassels: boolean = Number.isSafeInteger(tasselCount) && tasselCount > 0;
    const tasselStep: Measure = validTassels
      ? AutoMovieArchetypeMeasure.ratio(width, tasselCount)
      : width;
    const tasselHalf: Measure = AutoMovieArchetypeMeasure.product([0.5, build.tassels.width, tasselStep]);
    const combOuter = validTassels
      ? [
          { x: AutoMovieArchetypeMeasure.product([-0.5, width]), y: 0 },
          { x: AutoMovieArchetypeMeasure.product([0.5, width]), y: 0 },
          ...Array.from({ length: tasselCount }, (_, index) => {
            const rev: number = tasselCount - 1 - index;
            const cx: Measure = AutoMovieArchetypeMeasure.difference(
              AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.sum([rev, 0.5]), tasselStep]),
              AutoMovieArchetypeMeasure.product([0.5, width]),
            );
            const left: Measure = AutoMovieArchetypeMeasure.difference(cx, tasselHalf);
            const right: Measure = AutoMovieArchetypeMeasure.sum([cx, tasselHalf]);
            return [
              { x: right, y: tasselRoot },
              { x: right, y: fringeLen },
              { x: left, y: fringeLen },
              { x: left, y: tasselRoot },
            ];
          }).flat(),
        ]
      : [];
    const fringeLeaf: IAutoMoviePartLeaf | undefined = validTassels
      ? AutoMovieArchetypePart.leaf({
          element: {
            ...matterOf("fabric", allocated, colors.tassels, PILE_KG_PER_M3),
            shape: { type: "extrusion", outer: combOuter, depth: fringeThick },
          },
          ports: { base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] } } },
        })
      : undefined;
    const figY: Measure = AutoMovieArchetypeMeasure.product([
      AutoMovieArchetypeMeasure.difference(
        AutoMovieArchetypeMeasure.sum([1, FIGURE.over]),
        AutoMovieArchetypeMeasure.product([0.5, FIGURE.thick]),
      ),
      thickness,
    ]);
    const fringeZ: Measure = half;
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      figMount: { accepts: "support", frame: { type: "facing", xyz: [0, figY, 0], out: [0, 0, -1], along: [1, 0, 0] } },
      fringeNear: { accepts: "support", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.product([0.5, fringeThick]), AutoMovieArchetypeMeasure.product([-1, fringeZ])], out: [0, 0, -1], along: [1, 0, 0] } },
      fringeFar: { accepts: "support", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.product([0.5, fringeThick]), fringeZ], out: [0, 0, 1], along: [1, 0, 0] } },
    });
    const uses: Record<string, IAutoMoviePartUse> = {
      rig: AutoMovieArchetypePart.use(rig),
      mat: AutoMovieArchetypePart.use(matLeaf),
      border: AutoMovieArchetypePart.use(borderLeaf),
      arch: AutoMovieArchetypePart.use(archLeaf),
      ...(fringeLeaf !== undefined
        ? {
            fringeNear: AutoMovieArchetypePart.use(fringeLeaf),
            fringeFar: AutoMovieArchetypePart.use(fringeLeaf),
          }
        : {}),
    };
    const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
      mat: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("mat", "base")),
      border: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "figMount"), AutoMovieArchetypePart.ref("border", "base")),
      arch: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "figMount"), AutoMovieArchetypePart.ref("arch", "base")),
      ...(fringeLeaf !== undefined
        ? {
            fringeNear: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "fringeNear"), AutoMovieArchetypePart.ref("fringeNear", "base")),
            fringeFar: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "fringeFar"), AutoMovieArchetypePart.ref("fringeFar", "base")),
          }
        : {}),
    };
    const prayerMatDraw = AutoMovieArchetypeDraw.draw<"tassels">({
      family: "ritualProps",
      units: { tassels: "" },
      fixed: { tassels: tasselCount },
      limits: {
        tassels: AutoMovieArchetypeDraw.limitCount(0, "Prayer mat tassel count is a whole number."),
      },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      draw: prayerMatDraw,
      ...(totalKg === undefined ? {} : { totalKg }),
      uses,
      joins,
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        top: AutoMovieArchetypePart.ref("mat", "top"),
        kneeZone: AutoMovieArchetypePart.ref("mat", "kneeZone"),
        palmZone: AutoMovieArchetypePart.ref("mat", "palmZone"),
        foreheadZone: AutoMovieArchetypePart.ref("mat", "foreheadZone"),
      },
    });
  }

  if (params.kind === "incenseStick") {
    const ref = reference.incenseStick;
    const length: Measure = params.length ?? ref.length;
    const bare: Measure = params.bareLength ?? ref.bareLength;
    const coreR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.coreDiameter ?? ref.coreDiameter]);
    const coatedD: Measure = params.coatedDiameter ?? ref.coatedDiameter;
    const coatedR: Measure = AutoMovieArchetypeMeasure.product([0.5, coatedD]);
    const authored: boolean =
      params.length !== undefined ||
      params.bareLength !== undefined ||
      params.coreDiameter !== undefined ||
      params.coatedDiameter !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const core: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBar.straight({
        matter: matterOf("wood", allocated, colors.splint),
        length,
        radius: coreR,
      }),
      sites: {
        grip: site([0, AutoMovieArchetypeMeasure.product([0.5, bare]), 0], [0, 0, -1], [0, 1, 0], { type: "span", length: bare, radius: coreR }, "wood"),
      },
    };
    const coating: IAutoMoviePartLeaf = AutoMovieArchetypeBar.straight({
      matter: matterOf("wood", allocated, colors.coating, PASTE_KG_PER_M3),
      length: AutoMovieArchetypeMeasure.difference(length, bare),
      radius: coatedR,
      bore: coreR,
    });
    const ember: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeTurned.solid({
        matter: matterOf("wood", allocated, colors.ember, PASTE_KG_PER_M3),
        stations: [
          { y: 0, radius: coatedR },
          { y: coatedD, radius: coreR },
        ],
      }),
      sites: {
        tip: site([0, coatedD, 0], [0, 1, 0], [1, 0, 0], { type: "point" }, "wood"),
      },
    };
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      coatMount: { accepts: "support", frame: { type: "facing", xyz: [0, bare, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      emberMount: { accepts: "support", frame: { type: "facing", xyz: [0, length, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        core: AutoMovieArchetypePart.use(core),
        coating: AutoMovieArchetypePart.use(coating),
        ember: AutoMovieArchetypePart.use(ember),
      },
      joins: {
        core: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("core", "base")),
        coating: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "coatMount"), AutoMovieArchetypePart.ref("coating", "base")),
        ember: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "emberMount"), AutoMovieArchetypePart.ref("ember", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        grip: AutoMovieArchetypePart.ref("core", "grip"),
        tip: AutoMovieArchetypePart.ref("ember", "tip"),
      },
    });
  }

  if (params.kind === "incenseBurner") {
    const ref = reference.incenseBurner;
    const form = { ...builds.incenseBurner, ...params.build };
    const diameter: Measure = params.diameter ?? ref.diameter;
    const height: Measure = params.height ?? ref.height;
    const wall: Measure = params.wallThickness ?? ref.wallThickness;
    const floorThick: Measure = params.floorThickness ?? ref.floorThickness;
    const ashDepth: Measure = params.ashDepth ?? ref.ashDepth;
    const footH: Measure = params.footHeight ?? ref.footHeight;
    const footR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.footDiameter ?? ref.footDiameter]);
    const authored: boolean =
      params.diameter !== undefined ||
      params.height !== undefined ||
      params.wallThickness !== undefined ||
      params.floorThickness !== undefined ||
      params.ashDepth !== undefined ||
      params.footHeight !== undefined ||
      params.footDiameter !== undefined ||
      params.build !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
    const floorTop: Measure = AutoMovieArchetypeMeasure.sum([footH, floorThick]);
    const ashTop: Measure = AutoMovieArchetypeMeasure.sum([floorTop, ashDepth]);
    const topY: Measure = AutoMovieArchetypeMeasure.sum([footH, height]);
    const inner = (share: number): Measure =>
      AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([share, radius]), wall);
    const inAsh = (up: number): Measure => AutoMovieArchetypeMeasure.sum([floorTop, AutoMovieArchetypeMeasure.product([up, ashDepth])]);
    const toRim = (up: number): Measure =>
      AutoMovieArchetypeMeasure.sum([
        AutoMovieArchetypeMeasure.product([1 - up, ashTop]),
        AutoMovieArchetypeMeasure.product([up, topY]),
      ]);
    const bronze = matterOf("steel", allocated, colors.bowl, BRONZE_KG_PER_M3);
    const floorLeaf = AutoMovieArchetypeTurned.solid({
      matter: bronze,
      stations: [
        { y: 0, radius: AutoMovieArchetypeMeasure.product([form.body[0]!.radius, radius]) },
        { y: floorThick, radius: AutoMovieArchetypeMeasure.product([form.body[0]!.radius, radius]) },
      ],
    });
    const wallLeaf: IAutoMoviePartLeaf = turnedLeaf(bronze, [
      ...form.body.map(({ at, radius: share }) => ({
        y: inAsh(at),
        radius: AutoMovieArchetypeMeasure.product([share, radius]),
        bore: inner(share),
      })),
      ...form.mouth.map(({ at, radius: share }) => ({
        y: toRim(at),
        radius: AutoMovieArchetypeMeasure.product([share, radius]),
        bore: inner(share),
      })),
    ]);
    const ashLeaf: IAutoMoviePartLeaf = turnedLeaf(
      matterOf("stone", allocated, colors.ash, form.ash * BRONZE_KG_PER_M3),
      form.body.map(({ at, radius: share }) => ({
        y: inAsh(at),
        radius: inner(share),
      })),
      {
        ashMount: site([0, ashTop, 0], [0, 1, 0], [1, 0, 0], { type: "round", radius: inner(form.body.at(-1)!.radius) }, "stone"),
      },
    );
    const ringR: Measure = AutoMovieArchetypeMeasure.product([form.feet, radius]);
    const footLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.between({
      matter: bronze,
      from: [ringR, 0, 0],
      to: [ringR, footH, 0],
      radius: footR,
    });
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      floorMount: { accepts: "support", frame: { type: "facing", xyz: [0, footH, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        floor: AutoMovieArchetypePart.use(floorLeaf),
        wall: AutoMovieArchetypePart.use(wallLeaf),
        ash: AutoMovieArchetypePart.use(ashLeaf),
        feet: AutoMovieArchetypePart.use(footLeaf, {
          course: { shape: { type: "circle" }, count: FOOT_COUNT, least: 3 },
        }),
      },
      joins: {
        floor: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floorMount"), AutoMovieArchetypePart.ref("floor", "base")),
        wall: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("wall", "base")),
        ash: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("ash", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: { ashMount: AutoMovieArchetypePart.ref("ash", "ashMount") },
    });
  }

  // Default: meditationCushion.
  const ref = reference.meditationCushion;
  const form = { ...builds.meditationCushion, ...params.build };
  const diameter: Measure = params.diameter ?? ref.diameter;
  const height: Measure = params.height ?? ref.height;
  const authored: boolean =
    params.diameter !== undefined || params.height !== undefined || params.build !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
  const edge: Measure = AutoMovieArchetypeMeasure.product([0.5 * form.panel.at(-1)!.radius, diameter]);
  const mirrored = (rings: readonly AutoMovieArchetypeRitualProps.IRing[]) =>
    rings.map(({ at, radius }) => ({ at: 1 - at, radius })).reverse();
  const toStations = (
    rings: readonly AutoMovieArchetypeRitualProps.IRing[],
    bore: Measure,
  ): readonly AutoMovieArchetypeTurned.IStation[] =>
    rings.map(({ at, radius }) => ({
      y: AutoMovieArchetypeMeasure.product([at, height]),
      radius: AutoMovieArchetypeMeasure.product([0.5 * radius, diameter]),
      bore,
    }));
  const seatSide: Measure = AutoMovieArchetypeMeasure.product([0.7071067811865476 * form.panel[0]!.radius, diameter]);
  const bodyLeafBase: IAutoMoviePartLeaf = turnedLeaf(
    matterOf("fabric", allocated, colors.cloth, FILLING_KG_PER_M3),
    toStations([...form.panel, ...form.side, ...mirrored(form.panel)], 0),
    {
      seat: site([0, height, 0], [0, 1, 0], [1, 0, 0], { type: "rectangle", width: seatSide, depth: seatSide }, "fabric"),
    },
  );
  const bodyLeaf: IAutoMoviePartLeaf =
    params.squeeze === undefined
      ? bodyLeafBase
      : { ...bodyLeafBase, yields: params.squeeze };
  const lowerPiping: IAutoMoviePartLeaf = turnedLeaf(
    { weight: { type: "drawing" }, material: "fabric", color: colors.piping },
    toStations(form.piping, edge),
  );
  const upperPiping: IAutoMoviePartLeaf = turnedLeaf(
    { weight: { type: "drawing" }, material: "fabric", color: colors.piping },
    toStations(mirrored(form.piping), edge),
  );
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      body: AutoMovieArchetypePart.use(bodyLeaf),
      lowerPiping: AutoMovieArchetypePart.use(lowerPiping),
      upperPiping: AutoMovieArchetypePart.use(upperPiping),
    },
    joins: {
      body: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("body", "base")),
      lowerPiping: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("lowerPiping", "base")),
      upperPiping: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("upperPiping", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: { seat: AutoMovieArchetypePart.ref("body", "seat") },
  });
}
