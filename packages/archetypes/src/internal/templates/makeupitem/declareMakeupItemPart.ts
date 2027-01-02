import { MAKEUP_ITEM_REFERENCE } from "./MAKEUP_ITEM_REFERENCE";
import { MAKEUP_ITEM_BUILDS } from "./MAKEUP_ITEM_BUILDS";
import { MAKEUP_ITEM_COLORS } from "./MAKEUP_ITEM_COLORS";
import type {
  IAutoMovieColor,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFilling } from "../../../primitives/media/AutoMovieArchetypeFilling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeTaper } from "../../../primitives/shapes/AutoMovieArchetypeTaper";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { AutoMovieArchetypeFlex } from "../../../templates/mechanisms/AutoMovieArchetypeFlex";
import { AutoMovieArchetypeFrame } from "../../../templates/mechanisms/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeMounted } from "../../../templates/mechanisms/IAutoMovieArchetypeMounted";
import type { AutoMovieArchetypeMakeupItem } from "../../../templates/props/AutoMovieArchetypeMakeupItem";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

const HAIR_KG_PER_M3: number = 400;

function matterOf(kind: AutoMovieArchetypeMatter.Kind, allocated: boolean, color: string) {
  const base = allocated
    ? AutoMovieArchetypeMatter.shared(kind)
    : AutoMovieArchetypeMatter.weighed(kind);
  return { ...base, color };
}

function port(
  xyz: readonly [M, M, M],
  out: readonly [number, number, number],
  along: readonly [number, number, number],
  accepts: "support" | "both",
): IAutoMoviePartLeaf.IPort {
  return { accepts, frame: { type: "facing", xyz, out, along } };
}

function site(
  xyz: readonly [M, M, M],
  out: readonly [number, number, number],
  along: readonly [number, number, number],
  surface: Surface["surface"],
  material: string,
): Surface {
  return { frame: { type: "facing", xyz, out, along }, surface, material };
}

function withSites(leaf: IAutoMoviePartLeaf, sites: Readonly<Record<string, Surface>>): IAutoMoviePartLeaf {
  return { ...leaf, sites: { ...leaf.sites, ...sites } };
}

function lyingAxis(
  firstRadius: M,
  secondRadius: M,
  secondAt: M,
  mounts: Readonly<Record<string, M>>,
): IAutoMoviePartFrameOnly {
  const slope: M = AutoMovieArchetypeMeasure.asin(
    AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.difference(secondRadius, firstRadius), secondAt),
  );
  const frame: IAutoMoviePartLeaf.IPort = {
    accepts: "support",
    frame: { type: "turns", xyz: [0, firstRadius, 0], turns: [{ axis: "x", degrees: AutoMovieArchetypeMeasure.difference(90, slope) }] },
  };
  const ports: Record<string, IAutoMoviePartLeaf.IPort> = {
    base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
  };
  for (const [name, along] of Object.entries(mounts)) {
    ports[name] = {
      accepts: "support",
      frame: {
        type: "turns",
        xyz: [0, firstRadius, along],
        turns: [{ axis: "x", degrees: AutoMovieArchetypeMeasure.difference(90, slope) }],
      },
    };
  }
  void frame;
  return AutoMovieArchetypePart.frame(ports);
}

/** Declare a makeup brush, mascara tube or mascara wand on the origin. */
export function declareMakeupItemPart(
  params: AutoMovieArchetypeMakeupItem.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeMakeupItem.REFERENCE = MAKEUP_ITEM_REFERENCE;
  const builds: typeof AutoMovieArchetypeMakeupItem.BUILDS = MAKEUP_ITEM_BUILDS;
  const defaultColors: typeof AutoMovieArchetypeMakeupItem.COLORS = MAKEUP_ITEM_COLORS;
  if (params.kind === "mascaraTube") {
    return mascaraTube(params, reference.mascaraTube, defaultColors);
  }
  if (params.kind === "mascaraWand") {
    return mascaraWand(params, reference.mascaraWand, builds.mascaraWand, defaultColors);
  }
  return makeupBrush(params, reference.makeupBrush, builds.makeupBrush, defaultColors);
}

function makeupBrush(
  params: AutoMovieArchetypeMakeupItem.IBrushPartParams,
  ref: AutoMovieArchetypeMakeupItem.IReference["makeupBrush"],
  stock: AutoMovieArchetypeMakeupItem.IBrushBuild,
  defaultColors: typeof AutoMovieArchetypeMakeupItem.COLORS,
): IAutoMoviePartAssembly {
  const colors = { ...defaultColors, ...params.colors };
  const handleLength: M = params.handleLength ?? ref.handleLength;
  const handleDiameter: M = params.handleDiameter ?? ref.handleDiameter;
  const ferruleLength: M = params.ferruleLength ?? ref.ferruleLength;
  const ferruleDiameter: M = params.ferruleDiameter ?? ref.ferruleDiameter;
  const bristleLength: M = params.bristleLength ?? ref.bristleLength;
  const bristleDiameter: M = params.bristleDiameter ?? ref.bristleDiameter;
  const authored: boolean =
    params.handleLength !== undefined ||
    params.handleDiameter !== undefined ||
    params.ferruleLength !== undefined ||
    params.ferruleDiameter !== undefined ||
    params.bristleLength !== undefined ||
    params.bristleDiameter !== undefined ||
    params.build !== undefined ||
    params.buttDiameter !== undefined ||
    params.bristleBelly !== undefined ||
    params.bristleTip !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: M | undefined = params.kg ?? (authored ? undefined : ref.mass);
  const thickest: number = params.build?.belly ?? stock.belly;
  const handleRadius: M = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const ferruleRadius: M = AutoMovieArchetypeMeasure.product([0.5, ferruleDiameter]);
  const bristleRadius: M = AutoMovieArchetypeMeasure.product([0.5, bristleDiameter]);
  const buttRadius: M = AutoMovieArchetypeMeasure.product([
    0.5,
    params.buttDiameter ?? AutoMovieArchetypeMeasure.product([0.7, handleDiameter]),
  ]);
  const tipRadius: M = AutoMovieArchetypeMeasure.product([
    0.5,
    params.bristleTip ?? AutoMovieArchetypeMeasure.product([0.3, bristleDiameter]),
  ]);
  const belly: M = params.bristleBelly ?? AutoMovieArchetypeMeasure.product([0.6, bristleLength]);
  const root: M = AutoMovieArchetypeMeasure.sum([handleLength, ferruleLength]);

  const handle = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: buttRadius },
        { y: AutoMovieArchetypeMeasure.product([thickest, handleLength]), radius: handleRadius },
        { y: handleLength, radius: ferruleRadius },
      ],
      matter: matterOf("wood", allocated, colors.handle),
    }),
    {
      grip: site(
        [0, AutoMovieArchetypeMeasure.product([0.5, handleLength]), 0],
        [0, 0, 1],
        [0, 1, 0],
        { type: "span", length: handleLength, radius: handleRadius },
        "wood",
      ),
    },
  );
  const ferrule = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius: ferruleRadius },
      { y: ferruleLength, radius: ferruleRadius },
    ],
    matter: matterOf("aluminium", allocated, colors.ferrule),
  });
  const ellipse = (angle: number): AutoMovieArchetypeTaper.IOvalStation => {
    const cosine: M = { function: "cos", of: angle };
    const sine: M = { function: "sin", of: angle };
    const radius: M = AutoMovieArchetypeMeasure.sum([
      tipRadius,
      AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(bristleRadius, tipRadius), cosine]),
    ]);
    const width: M = AutoMovieArchetypeMeasure.product([2, radius]);
    return {
      y: AutoMovieArchetypeMeasure.sum([
        belly,
        AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(bristleLength, belly), sine]),
      ]),
      width,
      depth: width,
    };
  };
  const headStations: readonly [
    AutoMovieArchetypeTaper.IOvalStation,
    AutoMovieArchetypeTaper.IOvalStation,
    ...AutoMovieArchetypeTaper.IOvalStation[],
  ] = [
    { y: 0, width: AutoMovieArchetypeMeasure.product([2, ferruleRadius]), depth: AutoMovieArchetypeMeasure.product([2, ferruleRadius]) },
    ellipse(0),
    ellipse(30),
    ellipse(60),
    ellipse(90),
  ];
  const hairWeight = allocated
    ? { type: "allocated" as const, density: HAIR_KG_PER_M3 }
    : { type: "density" as const, kgPerM3: HAIR_KG_PER_M3 };
  const bristles = withSites(
    AutoMovieArchetypeTaper.oval({
      stations: headStations,
      matter: { material: "fabric", color: colors.bristles, weight: hairWeight },
    }),
    {
      tip: site([0, bristleLength, 0], [0, 1, 0], [1, 0, 0], { type: "round", radius: tipRadius }, "fabric"),
    },
  );
  const powder = params.powder;
  const coat: IAutoMoviePartLeaf | undefined =
    powder === undefined
      ? undefined
      : AutoMovieArchetypeTaper.oval({
          stations: headStations,
          matter: {
            weight: { type: "allocated", density: 0 },
            baseColor: { r: powder.r, g: powder.g, b: powder.b, a: 1, hex: null } satisfies IAutoMovieColor,
            opacity: 0,
            decal: true,
          },
        });
  const carrier = lyingAxis(buttRadius, bristleRadius, AutoMovieArchetypeMeasure.sum([root, belly]), {
    handle: 0,
    ferrule: handleLength,
    bristles: root,
  });
  const powderChannel =
    powder === undefined
      ? {}
      : {
          controls: { powder: { channel: "powder" } },
          rig: { channels: [{ id: "powder", unit: "share" as const, range: { least: 0, most: 1 }, rest: 0 }] },
        };
  const outputs =
    coat === undefined
      ? {}
      : { outputs: [{ channel: "powder", factor: 1, to: { type: "look" as const, part: "powderCoat", property: "opacity" as const } }] };
  const give = params.give;
  if (give === undefined) {
    const members: Record<string, IAutoMovieArchetypeMounted.IFixed> = {
      handle: { part: handle, at: AutoMovieArchetypePart.ref("body", "handle"), demand: { mount: "base" } },
      ferrule: { part: ferrule, at: AutoMovieArchetypePart.ref("body", "ferrule"), demand: { mount: "base" } },
      bristles: { part: bristles, at: AutoMovieArchetypePart.ref("body", "bristles"), demand: { mount: "base" } },
    };
    if (coat !== undefined) {
      members.powderCoat = { part: coat, at: AutoMovieArchetypePart.ref("body", "bristles"), demand: { mount: "base" } };
    }
    const frame = AutoMovieArchetypeFrame.part({
      base: "body",
      body: carrier,
      members,
      publish: {
        ports: { base: AutoMovieArchetypePart.ref("body", "base") },
        sites: { grip: AutoMovieArchetypePart.ref("handle", "grip"), tip: AutoMovieArchetypePart.ref("bristles", "tip") },
        ...(totalKg === undefined ? {} : { totalKg }),
        ...powderChannel,
      },
    });
    return coat === undefined ? frame : { ...frame, ...outputs };
  }
  const bend = (id: string) => ({
    id,
    about: { x: 1, y: 0, z: 0 },
    sag: give,
    length: bristleLength,
    longest: AutoMovieArchetypeMeasure.ratio(bristleLength, 8),
    halvings: 3,
    held: "first" as const,
  });
  const base = AutoMovieArchetypeFrame.part({
    base: "body",
    body: carrier,
    members: {
      handle: { part: handle, at: AutoMovieArchetypePart.ref("body", "handle"), demand: { mount: "base" } },
      ferrule: { part: ferrule, at: AutoMovieArchetypePart.ref("body", "ferrule"), demand: { mount: "base" } },
    },
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("body", "base"), bristles: AutoMovieArchetypePart.ref("body", "bristles") },
      sites: { grip: AutoMovieArchetypePart.ref("handle", "grip") },
    },
  });
  const members: Record<string, AutoMovieArchetypeFlex.IFromMember> = {
    bristles: {
      member: { part: bristles, at: AutoMovieArchetypePart.ref("body", "bristles"), demand: { mount: "base" }, publish: { sites: { tip: "tip" } } },
      bend: bend("bristlesBend"),
    },
  };
  if (coat !== undefined) {
    members.powderCoat = {
      member: { part: coat, at: AutoMovieArchetypePart.ref("body", "bristles"), demand: { mount: "base" } },
      bend: bend("powderCoatBend"),
    };
  }
  const bent = AutoMovieArchetypeFlex.from({
    base: "body",
    body: base,
    drive: { name: "lean", bothWays: true },
    members,
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("body", "base") },
      sites: { grip: AutoMovieArchetypePart.ref("body", "grip"), tip: AutoMovieArchetypePart.ref("bristles", "tip") },
      ...(totalKg === undefined ? {} : { totalKg }),
      ...powderChannel,
    },
  });
  return coat === undefined ? bent : { ...bent, ...outputs };
}

function mascaraTube(
  params: AutoMovieArchetypeMakeupItem.IMascaraTubePartParams,
  ref: AutoMovieArchetypeMakeupItem.IReference["mascaraTube"],
  defaultColors: typeof AutoMovieArchetypeMakeupItem.COLORS,
): IAutoMoviePartAssembly {
  const { mascara } = params;
  const colors = { ...defaultColors, ...params.colors };
  const tubeLength: M = params.tubeLength ?? ref.tubeLength;
  const wall: M = params.wallThickness ?? ref.wallThickness;
  const tubeDiameter: M = params.tubeDiameter ?? ref.tubeDiameter;
  const capDiameter: M = params.capDiameter ?? ref.capDiameter;
  const capLength: M = params.capLength ?? ref.capLength;
  const authored: boolean =
    params.tubeLength !== undefined ||
    params.wallThickness !== undefined ||
    params.tubeDiameter !== undefined ||
    params.capDiameter !== undefined ||
    params.capLength !== undefined ||
    params.neckLength !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: M | undefined = params.kg ?? (authored ? undefined : ref.mass);
  const tubeRadius: M = AutoMovieArchetypeMeasure.product([0.5, tubeDiameter]);
  const capRadius: M = AutoMovieArchetypeMeasure.product([0.5, capDiameter]);
  const edge: M = AutoMovieArchetypeMeasure.product([0.5, wall]);
  const cut: M = AutoMovieArchetypeMeasure.difference(tubeRadius, edge);
  const inner: M = AutoMovieArchetypeMeasure.difference(tubeRadius, wall);
  const neck: M = AutoMovieArchetypeMeasure.difference(capRadius, wall);
  const mouth: M = AutoMovieArchetypeMeasure.difference(neck, wall);
  const rise: M = params.neckLength ?? AutoMovieArchetypeMeasure.product([0.4, capLength]);
  const room: M = AutoMovieArchetypeMeasure.difference(tubeLength, AutoMovieArchetypeMeasure.product([2, wall]));
  const shoulder: M = AutoMovieArchetypeMeasure.difference(tubeLength, wall);
  const plastic = matterOf("plastic", allocated, colors.tube);
  const tubeBottom = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius: cut },
      { y: edge, radius: tubeRadius },
      { y: wall, radius: tubeRadius },
    ],
    matter: plastic,
  });
  const tube = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: tubeRadius, bore: inner },
        { y: room, radius: tubeRadius, bore: inner },
      ],
      matter: plastic,
    }),
    {
      tubeBody: site(
        [0, AutoMovieArchetypeMeasure.product([0.5, room]), 0],
        [0, 0, 1],
        [0, 1, 0],
        { type: "span", length: tubeLength, radius: tubeRadius },
        "plastic",
      ),
    },
  );
  const shoulderPart = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: tubeRadius, bore: mouth },
        { y: edge, radius: tubeRadius, bore: mouth },
        { y: wall, radius: cut, bore: mouth },
      ],
      matter: plastic,
    }),
    {
      wandSeat: site(
        [0, wall, 0],
        [0, 1, 0],
        [1, 0, 0],
        {
          type: "round",
          radius: AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([cut, neck])]),
          thickness: AutoMovieArchetypeMeasure.difference(cut, neck),
        },
        "plastic",
      ),
    },
  );
  const neckPart = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius: neck, bore: mouth },
      { y: rise, radius: neck, bore: mouth },
    ],
    matter: plastic,
  });
  const fill = {
    room: { type: "cylinder" as const, radius: inner, height: room },
    level: { share: mascara?.level ?? 0 },
    repose: 90,
    look: { color: colors.mascara, roughness: 0.5 },
  };
  const contents =
    mascara === undefined
      ? undefined
      : mascara.density === undefined
        ? AutoMovieArchetypeFilling.part(fill)
        : AutoMovieArchetypeFilling.part({ ...fill, density: mascara.density });
  const carrier = AutoMovieArchetypePart.frame({
    base: port([0, 0, 0], [0, 1, 0], [1, 0, 0], "both"),
    bottom: port([0, 0, 0], [0, 1, 0], [1, 0, 0], "support"),
    tube: port([0, wall, 0], [0, 1, 0], [1, 0, 0], "support"),
    shoulder: port([0, shoulder, 0], [0, 1, 0], [1, 0, 0], "support"),
    neck: port([0, tubeLength, 0], [0, 1, 0], [1, 0, 0], "support"),
    contents: port([0, wall, 0], [0, 1, 0], [1, 0, 0], "support"),
  });
  const members: Record<string, IAutoMovieArchetypeMounted.IFixed> = {
    tubeBottom: { part: tubeBottom, at: AutoMovieArchetypePart.ref("body", "bottom"), demand: { mount: "base" } },
    tube: { part: tube, at: AutoMovieArchetypePart.ref("body", "tube"), demand: { mount: "base" } },
    shoulder: { part: shoulderPart, at: AutoMovieArchetypePart.ref("body", "shoulder"), demand: { mount: "base" } },
    neck: { part: neckPart, at: AutoMovieArchetypePart.ref("body", "neck"), demand: { mount: "base" } },
  };
  if (contents !== undefined) {
    members.contents = { part: contents, at: AutoMovieArchetypePart.ref("body", "contents"), demand: { mount: "base" } };
  }
  return AutoMovieArchetypeFrame.part({
    base: "body",
    body: carrier,
    members,
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("body", "base") },
      sites: { tubeBody: AutoMovieArchetypePart.ref("tube", "tubeBody"), wandSeat: AutoMovieArchetypePart.ref("shoulder", "wandSeat") },
      ...(contents === undefined ? {} : { controls: { filling: AutoMovieArchetypePart.ref("contents", "filling") } }),
      ...(totalKg === undefined ? {} : { totalKg }),
    },
  });
}

function mascaraWand(
  params: AutoMovieArchetypeMakeupItem.IMascaraWandPartParams,
  ref: AutoMovieArchetypeMakeupItem.IReference["mascaraWand"],
  stock: AutoMovieArchetypeMakeupItem.IWandBuild,
  defaultColors: typeof AutoMovieArchetypeMakeupItem.COLORS,
): IAutoMoviePartAssembly {
  const { belly: widest, tip, end, root } = { ...stock, ...params.build };
  const colors = { ...defaultColors, ...params.colors };
  const capLength: M = params.capLength ?? ref.capLength;
  const capDiameter: M = params.capDiameter ?? ref.capDiameter;
  const wall: M = params.wallThickness ?? ref.wallThickness;
  const stemLength: M = params.stemLength ?? ref.stemLength;
  const stemDiameter: M = params.stemDiameter ?? ref.stemDiameter;
  const brushLength: M = params.brushLength ?? ref.brushLength;
  const brushDiameter: M = params.brushDiameter ?? ref.brushDiameter;
  const authored: boolean =
    params.capLength !== undefined ||
    params.capDiameter !== undefined ||
    params.wallThickness !== undefined ||
    params.stemLength !== undefined ||
    params.stemDiameter !== undefined ||
    params.brushLength !== undefined ||
    params.brushDiameter !== undefined ||
    params.build !== undefined ||
    params.skirtDepth !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: M | undefined = params.kg ?? (authored ? undefined : ref.mass);
  const capRadius: M = AutoMovieArchetypeMeasure.product([0.5, capDiameter]);
  const stemRadius: M = AutoMovieArchetypeMeasure.product([0.5, stemDiameter]);
  const headRadius: M = AutoMovieArchetypeMeasure.product([0.5, brushDiameter]);
  const skirt: M = params.skirtDepth ?? AutoMovieArchetypeMeasure.product([0.45, capLength]);
  const solid: M = AutoMovieArchetypeMeasure.difference(capLength, skirt);
  const held: M = AutoMovieArchetypeMeasure.sum([skirt, AutoMovieArchetypeMeasure.product([root, capLength])]);
  const belly: M = AutoMovieArchetypeMeasure.product([widest, brushLength]);
  const capSkirt = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: capRadius, bore: AutoMovieArchetypeMeasure.difference(capRadius, wall) },
        { y: skirt, radius: capRadius, bore: AutoMovieArchetypeMeasure.difference(capRadius, wall) },
      ],
      matter: matterOf("plastic", allocated, colors.cap),
    }),
    {
      seat: site(
        [0, skirt, 0],
        [0, 1, 0],
        [1, 0, 0],
        {
          type: "round",
          radius: AutoMovieArchetypeMeasure.difference(capRadius, AutoMovieArchetypeMeasure.product([0.5, wall])),
          thickness: wall,
        },
        "plastic",
      ),
    },
  );
  const cap = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: AutoMovieArchetypeMeasure.product([end.radius, capRadius]) },
        { y: AutoMovieArchetypeMeasure.product([end.length, capLength]), radius: capRadius },
        { y: solid, radius: capRadius },
      ],
      matter: matterOf("plastic", allocated, colors.cap),
    }),
    {
      capGrip: site(
        [0, AutoMovieArchetypeMeasure.product([0.5, solid]), 0],
        [0, 0, 1],
        [0, 1, 0],
        { type: "span", length: solid, radius: capRadius },
        "plastic",
      ),
    },
  );
  const stem = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius: stemRadius },
      { y: AutoMovieArchetypeMeasure.sum([held, stemLength]), radius: stemRadius },
    ],
    matter: matterOf("plastic", allocated, colors.rod),
  });
  const headStations: readonly [
    AutoMovieArchetypeTaper.IOvalStation,
    AutoMovieArchetypeTaper.IOvalStation,
    ...AutoMovieArchetypeTaper.IOvalStation[],
  ] = [
    { y: 0, width: AutoMovieArchetypeMeasure.product([2, stemRadius]), depth: AutoMovieArchetypeMeasure.product([2, stemRadius]) },
    { y: belly, width: AutoMovieArchetypeMeasure.product([2, headRadius]), depth: AutoMovieArchetypeMeasure.product([2, headRadius]) },
    {
      y: brushLength,
      width: AutoMovieArchetypeMeasure.product([2, AutoMovieArchetypeMeasure.product([tip, headRadius])]),
      depth: AutoMovieArchetypeMeasure.product([2, AutoMovieArchetypeMeasure.product([tip, headRadius])]),
    },
  ];
  const hairWeight = allocated
    ? { type: "allocated" as const, density: HAIR_KG_PER_M3 }
    : { type: "density" as const, kgPerM3: HAIR_KG_PER_M3 };
  const brush = withSites(
    AutoMovieArchetypeTaper.oval({
      stations: headStations,
      matter: { material: "fabric", color: colors.brush, weight: hairWeight },
    }),
    {
      wandTip: site([0, brushLength, 0], [0, 1, 0], [1, 0, 0], { type: "round", radius: AutoMovieArchetypeMeasure.product([tip, headRadius]) }, "fabric"),
    },
  );
  const mascara = params.mascara;
  const coat: IAutoMoviePartLeaf | undefined =
    mascara === undefined
      ? undefined
      : AutoMovieArchetypeTaper.oval({
          stations: headStations,
          matter: {
            weight: { type: "allocated", density: 0 },
            baseColor: { r: mascara.r, g: mascara.g, b: mascara.b, a: 1, hex: null } satisfies IAutoMovieColor,
            opacity: 0,
            decal: true,
          },
        });
  const carrier = lyingAxis(capRadius, headRadius, AutoMovieArchetypeMeasure.sum([stemLength, belly]), {
    cap: AutoMovieArchetypeMeasure.product([-1, capLength]),
    skirt: AutoMovieArchetypeMeasure.product([-1, skirt]),
    stem: AutoMovieArchetypeMeasure.product([-1, held]),
    brush: stemLength,
  });
  const mascaraChannel =
    mascara === undefined
      ? {}
      : {
          controls: { mascara: { channel: "mascara" } },
          rig: { channels: [{ id: "mascara", unit: "share" as const, range: { least: 0, most: 1 }, rest: 0 }] },
        };
  const outputs =
    coat === undefined
      ? {}
      : { outputs: [{ channel: "mascara", factor: 1, to: { type: "look" as const, part: "mascaraCoat", property: "opacity" as const } }] };
  const give = params.give;
  if (give === undefined) {
    const members: Record<string, IAutoMovieArchetypeMounted.IFixed> = {
      cap: { part: cap, at: AutoMovieArchetypePart.ref("body", "cap"), demand: { mount: "base" } },
      capSkirt: { part: capSkirt, at: AutoMovieArchetypePart.ref("body", "skirt"), demand: { mount: "base" } },
      stem: { part: stem, at: AutoMovieArchetypePart.ref("body", "stem"), demand: { mount: "base" } },
      brush: { part: brush, at: AutoMovieArchetypePart.ref("body", "brush"), demand: { mount: "base" } },
    };
    if (coat !== undefined) {
      members.mascaraCoat = { part: coat, at: AutoMovieArchetypePart.ref("body", "brush"), demand: { mount: "base" } };
    }
    const frame = AutoMovieArchetypeFrame.part({
      base: "body",
      body: carrier,
      members,
      publish: {
        ports: { base: AutoMovieArchetypePart.ref("body", "base") },
        sites: {
          capGrip: AutoMovieArchetypePart.ref("cap", "capGrip"),
          seat: AutoMovieArchetypePart.ref("capSkirt", "seat"),
          wandTip: AutoMovieArchetypePart.ref("brush", "wandTip"),
        },
        ...(totalKg === undefined ? {} : { totalKg }),
        ...mascaraChannel,
      },
    });
    return coat === undefined ? frame : { ...frame, ...outputs };
  }
  const bend = (id: string) => ({
    id,
    about: { x: 1, y: 0, z: 0 },
    sag: give,
    length: brushLength,
    longest: AutoMovieArchetypeMeasure.ratio(brushLength, 8),
    halvings: 3,
    held: "first" as const,
  });
  const base = AutoMovieArchetypeFrame.part({
    base: "body",
    body: carrier,
    members: {
      cap: { part: cap, at: AutoMovieArchetypePart.ref("body", "cap"), demand: { mount: "base" } },
      capSkirt: { part: capSkirt, at: AutoMovieArchetypePart.ref("body", "skirt"), demand: { mount: "base" } },
      stem: { part: stem, at: AutoMovieArchetypePart.ref("body", "stem"), demand: { mount: "base" } },
    },
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("body", "base"), brush: AutoMovieArchetypePart.ref("body", "brush") },
      sites: { capGrip: AutoMovieArchetypePart.ref("cap", "capGrip"), seat: AutoMovieArchetypePart.ref("capSkirt", "seat") },
    },
  });
  const members: Record<string, AutoMovieArchetypeFlex.IFromMember> = {
    brush: {
      member: { part: brush, at: AutoMovieArchetypePart.ref("body", "brush"), demand: { mount: "base" } },
      bend: bend("brushBend"),
    },
  };
  if (coat !== undefined) {
    members.mascaraCoat = {
      member: { part: coat, at: AutoMovieArchetypePart.ref("body", "brush"), demand: { mount: "base" } },
      bend: bend("mascaraCoatBend"),
    };
  }
  const bent = AutoMovieArchetypeFlex.from({
    base: "body",
    body: base,
    drive: { name: "lean", bothWays: true },
    members,
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("body", "base") },
      sites: {
        capGrip: AutoMovieArchetypePart.ref("body", "capGrip"),
        seat: AutoMovieArchetypePart.ref("body", "seat"),
        wandTip: AutoMovieArchetypePart.ref("brush", "wandTip"),
      },
      ...(totalKg === undefined ? {} : { totalKg }),
      ...mascaraChannel,
    },
  });
  return coat === undefined ? bent : { ...bent, ...outputs };
}
