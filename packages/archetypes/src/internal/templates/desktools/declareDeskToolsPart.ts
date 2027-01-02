import { DESK_TOOLS_REFERENCE } from "./DESK_TOOLS_REFERENCE";
import { DESK_TOOLS_BUILDS } from "./DESK_TOOLS_BUILDS";
import { DESK_TOOLS_COLORS } from "./DESK_TOOLS_COLORS";
import { DESK_TOOLS_COLOR } from "./DESK_TOOLS_COLOR";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeDeskTools } from "../../../templates/props/AutoMovieArchetypeDeskTools";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

const PRESSED_STEEL_KG_PER_M3: number = 600;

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

function site(
  xyz: readonly [Measure, Measure, Measure],
  out: readonly [number, number, number],
  along: readonly [number, number, number],
  surface: Surface["surface"],
  material: string,
): Surface {
  return { frame: { type: "facing", xyz, out, along }, surface, material };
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

function rectRing(w: Measure, d: Measure) {
  const hw: Measure = AutoMovieArchetypeMeasure.product([0.5, w]);
  const hd: Measure = AutoMovieArchetypeMeasure.product([0.5, d]);
  const nhw: Measure = AutoMovieArchetypeMeasure.product([-0.5, w]);
  const nhd: Measure = AutoMovieArchetypeMeasure.product([-0.5, d]);
  return [
    { x: nhw, y: nhd },
    { x: hw, y: nhd },
    { x: hw, y: hd },
    { x: nhw, y: hd },
  ];
}

/** Declare a stapler, rubber stamp, ink pad or file folder on the origin. */
export function declareDeskToolsPart(
  params: AutoMovieArchetypeDeskTools.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeDeskTools.REFERENCE = DESK_TOOLS_REFERENCE;
  const builds: typeof AutoMovieArchetypeDeskTools.BUILDS = DESK_TOOLS_BUILDS;
  const defaultColors: typeof AutoMovieArchetypeDeskTools.COLORS = DESK_TOOLS_COLORS;
  const folderColor: string = DESK_TOOLS_COLOR;
  if (params.kind === "rubberStamp") {
    const ref = reference.rubberStamp;
    const build = { ...builds.rubberStamp, ...params.build };
    const palette = { ...defaultColors.rubberStamp, ...params.colors };
    const width: Measure = params.faceWidth ?? ref.faceWidth;
    const depth: Measure = params.faceDepth ?? ref.faceDepth;
    const base: Measure = params.baseHeight ?? ref.baseHeight;
    const handle: Measure = params.handleHeight ?? ref.handleHeight;
    const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, params.handleDiameter ?? ref.handleDiameter]);
    const authored: boolean =
      params.faceWidth !== undefined ||
      params.faceDepth !== undefined ||
      params.baseHeight !== undefined ||
      params.handleHeight !== undefined ||
      params.handleDiameter !== undefined ||
      params.build !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const dieH: Measure = AutoMovieArchetypeMeasure.product([build.die, base]);
    const mountH: Measure = AutoMovieArchetypeMeasure.product([1 - build.die, base]);
    const dieLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({ matter: matterOf("rubber", allocated, palette.die), width, height: dieH, depth }),
      sites: {
        stampFace: site([0, AutoMovieArchetypeMeasure.product([-0.5, dieH]), 0], [0, -1, 0], [1, 0, 0], { type: "rectangle", width, depth }, "rubber"),
      },
    };
    const mountLeaf = AutoMovieArchetypeBlock.part({ matter: matterOf("wood", allocated, palette.mount), width, height: mountH, depth });
    const handleLeaf: IAutoMoviePartLeaf = turnedLeaf(
      matterOf("wood", allocated, palette.handle),
      build.handle.map((row) => ({
        y: AutoMovieArchetypeMeasure.product([row.at, handle]),
        radius: AutoMovieArchetypeMeasure.product([row.radius, radius]),
      })),
      {
        grip: site([0, AutoMovieArchetypeMeasure.product([0.5, handle]), 0], [0, 0, 1], [0, 1, 0], { type: "span", length: handle, radius }, "wood"),
      },
    );
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      mountAt: { accepts: "support", frame: { type: "facing", xyz: [0, dieH, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      handleAt: { accepts: "support", frame: { type: "facing", xyz: [0, base, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        die: AutoMovieArchetypePart.use(dieLeaf),
        mount: AutoMovieArchetypePart.use(mountLeaf),
        handle: AutoMovieArchetypePart.use(handleLeaf),
      },
      joins: {
        die: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("die", "base")),
        mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mountAt"), AutoMovieArchetypePart.ref("mount", "base")),
        handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "handleAt"), AutoMovieArchetypePart.ref("handle", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        grip: AutoMovieArchetypePart.ref("handle", "grip"),
        stampFace: AutoMovieArchetypePart.ref("die", "stampFace"),
      },
    });
  }

  if (params.kind === "fileFolder") {
    const ref = reference.fileFolder;
    const color: string = params.color ?? folderColor;
    const width: Measure = params.width ?? ref.width;
    const depth: Measure = params.depth ?? ref.depth;
    const cover: Measure = params.coverThickness ?? ref.coverThickness;
    const spineH: Measure = params.spineHeight ?? ref.spineHeight;
    const tabW: Measure = params.tabWidth ?? ref.tabWidth;
    const tabL: Measure = params.tabLength ?? ref.tabLength;
    const authored: boolean =
      params.width !== undefined ||
      params.depth !== undefined ||
      params.coverThickness !== undefined ||
      params.spineHeight !== undefined ||
      params.tabWidth !== undefined ||
      params.tabLength !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const paper = matterOf("paper", allocated, color);
    const leftX: Measure = AutoMovieArchetypeMeasure.product([-0.5, width]);
    const rightX: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
    const halfCover: Measure = AutoMovieArchetypeMeasure.product([0.5, cover]);
    const backCover = AutoMovieArchetypeBlock.part({ matter: paper, width, height: cover, depth });
    const spineLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({
        matter: paper,
        width: cover,
        height: AutoMovieArchetypeMeasure.difference(spineH, AutoMovieArchetypeMeasure.product([2, cover])),
        depth,
      }),
      sites: {
        spine: site([AutoMovieArchetypeMeasure.product([-1, halfCover]), 0, 0], [-1, 0, 0], [0, 0, 1], { type: "span", length: depth, radius: halfCover }, "paper"),
      },
    };
    const frontCoverBlock: IAutoMoviePartLeaf = AutoMovieArchetypeBlock.part({ matter: paper, width, height: cover, depth });
    const frontCover: IAutoMoviePartLeaf = {
      ...frontCoverBlock,
      ports: {
        ...frontCoverBlock.ports,
        hinge: { accepts: "both", frame: { type: "facing", xyz: [leftX, halfCover, 0], out: [0, 0, 1], along: [1, 0, 0] } },
      },
      sites: {
        coverEdge: site([rightX, 0, 0], [1, 0, 0], [0, 0, 1], { type: "span", length: AutoMovieArchetypeMeasure.product([0.5, depth]), radius: halfCover }, "paper"),
      },
    };
    const tabLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({ matter: paper, width: tabW, height: cover, depth: tabL }),
      sites: {
        tabGrip: site([0, 0, 0], [1, 0, 0], [0, 0, 1], { type: "span", length: tabL, radius: halfCover }, "paper"),
      },
    };
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      spineMount: { accepts: "support", frame: { type: "facing", xyz: [AutoMovieArchetypeMeasure.sum([leftX, halfCover]), cover, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      hingeMount: { accepts: "support", frame: { type: "facing", xyz: [leftX, spineH, 0], out: [0, 0, 1], along: [1, 0, 0] } },
      tabMount: { accepts: "support", frame: { type: "facing", xyz: [AutoMovieArchetypeMeasure.sum([rightX, AutoMovieArchetypeMeasure.product([0.5, tabW])]), 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        backCover: AutoMovieArchetypePart.use(backCover),
        spine: AutoMovieArchetypePart.use(spineLeaf),
        frontCover: AutoMovieArchetypePart.use(frontCover),
        tab: AutoMovieArchetypePart.use(tabLeaf),
      },
      joins: {
        backCover: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("backCover", "base")),
        spine: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "spineMount"), AutoMovieArchetypePart.ref("spine", "base")),
        frontCover: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rig", "hingeMount"), AutoMovieArchetypePart.ref("frontCover", "hinge"), [0, 270]),
        tab: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "tabMount"), AutoMovieArchetypePart.ref("tab", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      controls: { frontCover: { joint: "frontCover" } },
      sites: {
        spine: AutoMovieArchetypePart.ref("spine", "spine"),
        coverEdge: AutoMovieArchetypePart.ref("frontCover", "coverEdge"),
        tabGrip: AutoMovieArchetypePart.ref("tab", "tabGrip"),
      },
    });
  }

  if (params.kind === "inkPad") {
    const ref = reference.inkPad;
    const build = { ...builds.inkPad, ...params.build };
    const palette = { ...defaultColors.inkPad, ...params.colors };
    const width: Measure = params.width ?? ref.width;
    const depth: Measure = params.depth ?? ref.depth;
    const tray: Measure = params.trayHeight ?? ref.trayHeight;
    const padThick: Measure = params.padThickness ?? ref.padThickness;
    const lidH: Measure = params.lidHeight ?? ref.lidHeight;
    const inset: Measure = params.inset ?? ref.inset;
    const authored: boolean =
      params.width !== undefined ||
      params.depth !== undefined ||
      params.trayHeight !== undefined ||
      params.padThickness !== undefined ||
      params.lidHeight !== undefined ||
      params.inset !== undefined ||
      params.build !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const floor: Measure = AutoMovieArchetypeMeasure.product([build.floor, tray]);
    const lip: Measure = AutoMovieArchetypeMeasure.product([build.lip, lidH]);
    const roof: Measure = AutoMovieArchetypeMeasure.difference(lidH, lip);
    const wall: Measure = AutoMovieArchetypeMeasure.product([build.wall, inset]);
    const innerW: Measure = AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, inset]));
    const innerD: Measure = AutoMovieArchetypeMeasure.difference(depth, AutoMovieArchetypeMeasure.product([2, inset]));
    const withinW: Measure = AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, wall]));
    const withinD: Measure = AutoMovieArchetypeMeasure.difference(depth, AutoMovieArchetypeMeasure.product([2, wall]));
    const faceY: Measure = AutoMovieArchetypeMeasure.sum([tray, padThick]);
    const plastic = matterOf("plastic", allocated, palette.case);
    const rim = (height: Measure): IAutoMoviePartLeaf =>
      AutoMovieArchetypePart.leaf({
        element: {
          ...plastic,
          shape: {
            type: "extrusion",
            outer: rectRing(width, depth),
            holes: [rectRing(withinW, withinD)],
            depth: height,
          },
        },
        ports: { base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] } } },
      });
    const trayFloor = AutoMovieArchetypeBlock.part({ matter: plastic, width, height: floor, depth });
    const trayRim = rim(AutoMovieArchetypeMeasure.difference(tray, floor));
    const padLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({
        matter: matterOf("fabric", allocated, palette.pad),
        width: innerW,
        height: AutoMovieArchetypeMeasure.difference(faceY, floor),
        depth: innerD,
      }),
      sites: {
        padFace: site([0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(faceY, floor)]), 0], [0, 1, 0], [1, 0, 0], { type: "rectangle", width: innerW, depth: innerD }, "fabric"),
      },
    };
    const lidRig = AutoMovieArchetypePart.frame({
      hinge: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [-1, 0, 0], along: [0, 1, 0] } },
      rimMount: { accepts: "support", frame: { type: "facing", xyz: [0, 0, AutoMovieArchetypeMeasure.product([0.5, depth])], out: [0, 0, 1], along: [1, 0, 0] } },
      topMount: { accepts: "support", frame: { type: "facing", xyz: [0, lip, AutoMovieArchetypeMeasure.product([0.5, depth])], out: [0, 1, 0], along: [1, 0, 0] } },
    });
    const lidTop: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({ matter: plastic, width, height: roof, depth }),
      sites: {
        lidEdge: site([0, 0, AutoMovieArchetypeMeasure.product([0.5, depth])], [0, 0, 1], [1, 0, 0], { type: "span", length: width, radius: AutoMovieArchetypeMeasure.product([0.5, lidH]) }, "plastic"),
      },
    };
    const lidAsm = AutoMovieArchetypePart.assemble({
      base: "lidRig",
      uses: {
        lidRig: AutoMovieArchetypePart.use(lidRig),
        lidRim: AutoMovieArchetypePart.use(rim(lip)),
        lidTop: AutoMovieArchetypePart.use(lidTop),
      },
      joins: {
        lidRim: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("lidRig", "rimMount"), AutoMovieArchetypePart.ref("lidRim", "base")),
        lidTop: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("lidRig", "topMount"), AutoMovieArchetypePart.ref("lidTop", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("lidRig", "hinge") },
      sites: { lidEdge: AutoMovieArchetypePart.ref("lidTop", "lidEdge") },
    });
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      rimMount: { accepts: "support", frame: { type: "facing", xyz: [0, floor, 0], out: [0, 0, 1], along: [1, 0, 0] } },
      hingeMount: { accepts: "support", frame: { type: "facing", xyz: [0, tray, AutoMovieArchetypeMeasure.product([-0.5, depth])], out: [-1, 0, 0], along: [0, 1, 0] } },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        trayFloor: AutoMovieArchetypePart.use(trayFloor),
        trayRim: AutoMovieArchetypePart.use(trayRim),
        pad: AutoMovieArchetypePart.use(padLeaf),
        lid: AutoMovieArchetypePart.use(lidAsm),
      },
      joins: {
        trayFloor: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("trayFloor", "base")),
        trayRim: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "rimMount"), AutoMovieArchetypePart.ref("trayRim", "base")),
        pad: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "rimMount"), AutoMovieArchetypePart.ref("pad", "base")),
        lid: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rig", "hingeMount"), AutoMovieArchetypePart.ref("lid", "base"), [0, build.opening]),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      controls: { lid: { joint: "lid" } },
      sites: {
        padFace: AutoMovieArchetypePart.ref("pad", "padFace"),
        lidEdge: AutoMovieArchetypePart.ref("lid", "lidEdge"),
      },
    });
  }

  // Default: stapler.
  const ref = reference.stapler;
  const build = { ...builds.stapler, ...params.build };
  const palette = { ...defaultColors.stapler, ...params.colors };
  const length: Measure = params.length ?? ref.length;
  const width: Measure = params.width ?? ref.width;
  const baseH: Measure = params.baseHeight ?? ref.baseHeight;
  const armH: Measure = params.armHeight ?? ref.armHeight;
  const throat: Measure = params.throatHeight ?? ref.throatHeight;
  const authored: boolean =
    params.length !== undefined ||
    params.width !== undefined ||
    params.baseHeight !== undefined ||
    params.armHeight !== undefined ||
    params.throatHeight !== undefined ||
    params.build !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
  const half: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const side: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const back: Measure = AutoMovieArchetypeMeasure.product([-0.5, length]);
  const open: Measure = AutoMovieArchetypeMeasure.sum([baseH, throat]);
  const postD: Measure = AutoMovieArchetypeMeasure.product([build.post, length]);
  const anvilH: Measure = AutoMovieArchetypeMeasure.product([build.anvil, throat]);
  const anvilD: Measure = AutoMovieArchetypeMeasure.product([build.anvilDepth, length]);
  const wall: Measure = AutoMovieArchetypeMeasure.product([build.magazine.wall, width]);
  const outer: Measure = AutoMovieArchetypeMeasure.product([build.magazine.width, side]);
  const inner: Measure = AutoMovieArchetypeMeasure.difference(outer, wall);
  const deep: Measure = AutoMovieArchetypeMeasure.product([build.magazine.height, armH]);
  const long: Measure = AutoMovieArchetypeMeasure.product([build.magazine.length, length]);
  const front: Measure = AutoMovieArchetypeMeasure.product([0.5, long]);
  const pinZ: Measure = AutoMovieArchetypeMeasure.sum([back, postD]);
  const lidThick: Measure = AutoMovieArchetypeMeasure.product([1 - build.magazine.height, armH]);
  const staplesLen: Measure = AutoMovieArchetypeMeasure.product([build.staples, length]);
  const stripH: Measure = AutoMovieArchetypeMeasure.product([build.strip.height, AutoMovieArchetypeMeasure.difference(deep, wall)]);
  const bodyMatter = matterOf("steel", allocated, palette.body, PRESSED_STEEL_KG_PER_M3);
  const steelMatter = matterOf("steel", allocated, palette.steel);
  const capMatter = matterOf("steel", allocated, palette.cap, PRESSED_STEEL_KG_PER_M3);

  const baseLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({ matter: bodyMatter, width, height: baseH, depth: length }),
    sites: {
      rest: site([0, AutoMovieArchetypeMeasure.product([-0.5, baseH]), 0], [0, -1, 0], [1, 0, 0], { type: "rectangle", width, depth: length }, "rubber"),
      mouth: site([0, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, baseH]), AutoMovieArchetypeMeasure.product([0.5, throat])]), half], [0, 0, 1], [1, 0, 0], { type: "rectangle", width, depth: throat }, "steel"),
    },
  };
  const pedestalLeaf = AutoMovieArchetypeBlock.part({ matter: bodyMatter, width: AutoMovieArchetypeMeasure.product([build.pedestal, width]), height: throat, depth: postD });
  const anvilLeaf = AutoMovieArchetypeBlock.part({ matter: steelMatter, width: AutoMovieArchetypeMeasure.product([2, outer]), height: anvilH, depth: anvilD });
  const channelLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({ matter: steelMatter, width: AutoMovieArchetypeMeasure.product([2, outer]), height: deep, depth: long }),
    sites: {
      magazine: site([0, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([-0.5, deep]), wall]), 0], [0, 1, 0], [1, 0, 0], { type: "rectangle", width: AutoMovieArchetypeMeasure.product([2, inner]), depth: long }, "steel"),
    },
  };
  const staplesLeaf = AutoMovieArchetypeBlock.part({
    matter: steelMatter,
    width: AutoMovieArchetypeMeasure.product([2 * build.strip.width, inner]),
    height: stripH,
    depth: staplesLen,
  });
  const capLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({ matter: capMatter, width, height: lidThick, depth: length }),
    ports: {
      hinge: { accepts: "both", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.product([-0.5, lidThick]), back], out: [-1, 0, 0], along: [0, 1, 0] } },
    },
    sites: {
      push: site([0, AutoMovieArchetypeMeasure.product([0.5, lidThick]), AutoMovieArchetypeMeasure.product([0.25, length])], [0, 1, 0], [1, 0, 0], { type: "rectangle", width, depth: half }, "steel"),
    },
  };
  const armRig = AutoMovieArchetypePart.frame({
    pivot: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [1, 0, 0], along: [0, 1, 0] } },
    channelMount: { accepts: "support", frame: { type: "facing", xyz: [0, 0, AutoMovieArchetypeMeasure.product([-1, pinZ])], out: [0, 1, 0], along: [1, 0, 0] } },
    staplesMount: { accepts: "support", frame: { type: "facing", xyz: [0, wall, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.difference(front, pinZ), AutoMovieArchetypeMeasure.product([0.5, staplesLen]))], out: [0, 1, 0], along: [1, 0, 0] } },
    capHingeMount: { accepts: "support", frame: { type: "facing", xyz: [0, deep, AutoMovieArchetypeMeasure.difference(back, pinZ)], out: [-1, 0, 0], along: [0, 1, 0] } },
  });
  const armAsm = AutoMovieArchetypePart.assemble({
    base: "armRig",
    uses: {
      armRig: AutoMovieArchetypePart.use(armRig),
      channel: AutoMovieArchetypePart.use(channelLeaf),
      staples: AutoMovieArchetypePart.use(staplesLeaf),
      cap: AutoMovieArchetypePart.use(capLeaf),
    },
    joins: {
      channel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("armRig", "channelMount"), AutoMovieArchetypePart.ref("channel", "base")),
      staples: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("armRig", "staplesMount"), AutoMovieArchetypePart.ref("staples", "base")),
      capLift: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("armRig", "capHingeMount"), AutoMovieArchetypePart.ref("cap", "hinge"), [0, build.opening]),
    },
    ports: { base: AutoMovieArchetypePart.ref("armRig", "pivot") },
    controls: { capLift: { joint: "capLift" } },
    sites: {
      push: AutoMovieArchetypePart.ref("cap", "push"),
      magazine: AutoMovieArchetypePart.ref("channel", "magazine"),
    },
  });
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    pedestalMount: { accepts: "support", frame: { type: "facing", xyz: [0, baseH, AutoMovieArchetypeMeasure.sum([back, AutoMovieArchetypeMeasure.product([0.5, postD])])], out: [0, 1, 0], along: [1, 0, 0] } },
    anvilMount: { accepts: "support", frame: { type: "facing", xyz: [0, baseH, AutoMovieArchetypeMeasure.difference(front, AutoMovieArchetypeMeasure.product([0.5, anvilD]))], out: [0, 1, 0], along: [1, 0, 0] } },
    pressMount: { accepts: "support", frame: { type: "facing", xyz: [0, open, pinZ], out: [1, 0, 0], along: [0, 1, 0] } },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      base: AutoMovieArchetypePart.use(baseLeaf),
      pedestal: AutoMovieArchetypePart.use(pedestalLeaf),
      anvil: AutoMovieArchetypePart.use(anvilLeaf),
      arm: AutoMovieArchetypePart.use(armAsm),
    },
    joins: {
      base: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("base", "base")),
      pedestal: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "pedestalMount"), AutoMovieArchetypePart.ref("pedestal", "base")),
      anvil: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "anvilMount"), AutoMovieArchetypePart.ref("anvil", "base")),
      pressTop: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rig", "pressMount"), AutoMovieArchetypePart.ref("arm", "base"), [0, 90]),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    controls: {
      pressTop: { joint: "pressTop" },
      capLift: AutoMovieArchetypePart.ref("arm", "capLift"),
    },
    sites: {
      push: AutoMovieArchetypePart.ref("arm", "push"),
      magazine: AutoMovieArchetypePart.ref("arm", "magazine"),
      mouth: AutoMovieArchetypePart.ref("base", "mouth"),
      rest: AutoMovieArchetypePart.ref("base", "rest"),
    },
  });
}
