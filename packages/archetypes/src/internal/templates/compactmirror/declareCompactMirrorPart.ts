import { COMPACT_MIRROR_REFERENCE } from "./COMPACT_MIRROR_REFERENCE";
import { COMPACT_MIRROR_BUILDS } from "./COMPACT_MIRROR_BUILDS";
import { COMPACT_MIRROR_COLORS } from "./COMPACT_MIRROR_COLORS";
import type {
  IAutoMovieColor,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartSurface,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTaper } from "../../../primitives/shapes/AutoMovieArchetypeTaper";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { AutoMovieArchetypeFrame } from "../../../templates/mechanisms/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeLeaves } from "../../../templates/mechanisms/AutoMovieArchetypeLeaves";
import type { AutoMovieArchetypeCompactMirror } from "../../../templates/props/AutoMovieArchetypeCompactMirror";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

function matterOf(
  kind: AutoMovieArchetypeMatter.Kind,
  allocated: boolean,
  color: string,
) {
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

function withSites(
  leaf: IAutoMoviePartLeaf,
  sites: Readonly<Record<string, Surface>>,
): IAutoMoviePartLeaf {
  return { ...leaf, sites: { ...leaf.sites, ...sites } };
}

/** A shut compact on its base, or a hand mirror on its back with its handle toward `+Z`. */
export function declareCompactMirrorPart(
  params: AutoMovieArchetypeCompactMirror.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeCompactMirror.REFERENCE = COMPACT_MIRROR_REFERENCE;
  const builds: typeof AutoMovieArchetypeCompactMirror.BUILDS = COMPACT_MIRROR_BUILDS;
  const defaultColors: typeof AutoMovieArchetypeCompactMirror.COLORS = COMPACT_MIRROR_COLORS;
  return params.kind === "handMirror"
    ? handMirror(params, reference.handMirror, builds.handMirror, defaultColors.handMirror)
    : compact(
        params,
        reference.clamshellCompact,
        builds.clamshellCompact,
        defaultColors.clamshellCompact,
      );
}

function compact(
  params: AutoMovieArchetypeCompactMirror.ICompactPartParams,
  reference: (typeof AutoMovieArchetypeCompactMirror.REFERENCE)["clamshellCompact"],
  stock: AutoMovieArchetypeCompactMirror.IClamshellBuild,
  defaultColors: (typeof AutoMovieArchetypeCompactMirror.COLORS)["clamshellCompact"],
): IAutoMoviePartAssembly {
  const build = { ...stock, ...params.build };
  const colors = { ...defaultColors, ...params.colors };
  const diameter: M = params.diameter ?? reference.diameter;
  const thickness: M = params.thickness ?? reference.thickness;
  const authored: boolean =
    params.diameter !== undefined ||
    params.thickness !== undefined ||
    params.build !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: M | undefined = params.kg ?? (authored ? undefined : reference.mass);
  const { knuckle } = build;
  const radius: M = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const half: M = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const quarter: M = AutoMovieArchetypeMeasure.product([0.25, thickness]);
  const chamfer: M = AutoMovieArchetypeMeasure.product([build.chamfer, thickness]);
  const inner: M = AutoMovieArchetypeMeasure.difference(
    radius,
    AutoMovieArchetypeMeasure.product([2, chamfer]),
  );
  const panRadius: M = AutoMovieArchetypeMeasure.difference(
    radius,
    AutoMovieArchetypeMeasure.product([3, chamfer]),
  );
  const panHeight: M = AutoMovieArchetypeMeasure.product([build.pan, thickness]);
  const glassThick: M = AutoMovieArchetypeMeasure.product([build.glass, thickness]);
  const cover: M = AutoMovieArchetypeMeasure.product([0.75, thickness]);
  const axisZ: M = AutoMovieArchetypeMeasure.product([
    -1,
    AutoMovieArchetypeMeasure.sum([radius, AutoMovieArchetypeMeasure.product([knuckle.behind, chamfer])]),
  ]);
  const leafFront: M = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.difference(knuckle.leaf, 1),
    radius,
  ]);
  const leaf: M = AutoMovieArchetypeMeasure.difference(leafFront, axisZ);
  const knuckleWidth: M = AutoMovieArchetypeMeasure.product([knuckle.width, radius]);
  const apart: M = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.sum([knuckle.width, knuckle.play]),
    radius,
  ]);
  const tabWidth: M = AutoMovieArchetypeMeasure.product([build.tab, diameter]);
  const tabDepth: M = AutoMovieArchetypeMeasure.product([build.tabDepth, thickness]);
  const tabFoot: M = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.difference(1, build.tabRoot),
    radius,
  ]);
  const tabHeight: M = AutoMovieArchetypeMeasure.product([0.625, thickness]);

  const plastic = matterOf("plastic", allocated, colors.case);
  const baseFloor = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: AutoMovieArchetypeMeasure.difference(radius, chamfer) },
        { y: chamfer, radius },
        { y: quarter, radius },
      ],
      matter: plastic,
    }),
    {
      baseGrip: site(
        [0, 0, 0],
        [0, -1, 0],
        [1, 0, 0],
        { type: "round", radius: AutoMovieArchetypeMeasure.difference(radius, chamfer) },
        "plastic",
      ),
    },
  );
  const baseRim = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius, bore: inner },
      { y: quarter, radius, bore: inner },
    ],
    matter: plastic,
  });
  const pan = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: panRadius },
        { y: panHeight, radius: panRadius },
      ],
      matter: matterOf("plastic", allocated, colors.pan),
    }),
    {
      pan: site([0, panHeight, 0], [0, 1, 0], [1, 0, 0], { type: "round", radius: panRadius }, "plastic"),
    },
  );
  const powder = params.powder;
  const powderCoat =
    powder === undefined
      ? undefined
      : AutoMovieArchetypeTurned.solid({
          stations: [
            { y: 0, radius: panRadius },
            { y: panHeight, radius: panRadius },
          ],
          matter: {
            weight: { type: "drawing" },
            baseColor: { r: powder.r, g: powder.g, b: powder.b, a: 1, hex: null } satisfies IAutoMovieColor,
            opacity: 1,
            decal: true,
          },
        });
  const rod = (length: M): IAutoMoviePartLeaf =>
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: chamfer },
        { y: length, radius: chamfer },
      ],
      matter: plastic,
    });
  const hingeLeaf = (): IAutoMoviePartLeaf =>
    AutoMovieArchetypeBlock.part({
      width: knuckleWidth,
      height: chamfer,
      depth: leaf,
      matter: plastic,
    });
  const carrier = AutoMovieArchetypePart.frame({
    base: port([0, 0, 0], [0, 1, 0], [1, 0, 0], "both"),
    hinge: port([0, half, axisZ], [-1, 0, 0], [0, 1, 0], "both"),
    floor: port([0, 0, 0], [0, 1, 0], [1, 0, 0], "support"),
    rim: port([0, 0, 0], [0, 1, 0], [1, 0, 0], "support"),
    pan: port([0, quarter, 0], [0, 1, 0], [1, 0, 0], "support"),
    powder: port([0, quarter, 0], [0, 1, 0], [1, 0, 0], "support"),
    hingeLeft: port(
      [AutoMovieArchetypeMeasure.sum([apart, AutoMovieArchetypeMeasure.product([-0.5, knuckleWidth])]), half, axisZ],
      [1, 0, 0],
      [0, 1, 0],
      "support",
    ),
    hingeRight: port(
      [
        AutoMovieArchetypeMeasure.sum([
          AutoMovieArchetypeMeasure.product([-1, apart]),
          AutoMovieArchetypeMeasure.product([-0.5, knuckleWidth]),
        ]),
        half,
        axisZ,
      ],
      [1, 0, 0],
      [0, 1, 0],
      "support",
    ),
    hingeLeftLeaf: port(
      [
        apart,
        AutoMovieArchetypeMeasure.difference(half, chamfer),
        AutoMovieArchetypeMeasure.sum([axisZ, AutoMovieArchetypeMeasure.product([0.5, leaf])]),
      ],
      [0, 1, 0],
      [1, 0, 0],
      "support",
    ),
    hingeRightLeaf: port(
      [
        AutoMovieArchetypeMeasure.product([-1, apart]),
        AutoMovieArchetypeMeasure.difference(half, chamfer),
        AutoMovieArchetypeMeasure.sum([axisZ, AutoMovieArchetypeMeasure.product([0.5, leaf])]),
      ],
      [0, 1, 0],
      [1, 0, 0],
      "support",
    ),
  });
  const baseMembers: Record<
    string,
    { readonly part: IAutoMoviePartLeaf; readonly at: IAutoMoviePartRef; readonly demand: { readonly mount: string } }
  > = {
    baseFloor: { part: baseFloor, at: AutoMovieArchetypePart.ref("base", "floor"), demand: { mount: "base" } },
    baseRim: { part: baseRim, at: AutoMovieArchetypePart.ref("base", "rim"), demand: { mount: "base" } },
    pan: { part: pan, at: AutoMovieArchetypePart.ref("base", "pan"), demand: { mount: "base" } },
    hingeLeft: { part: rod(knuckleWidth), at: AutoMovieArchetypePart.ref("base", "hingeLeft"), demand: { mount: "base" } },
    hingeRight: { part: rod(knuckleWidth), at: AutoMovieArchetypePart.ref("base", "hingeRight"), demand: { mount: "base" } },
    hingeLeftLeaf: { part: hingeLeaf(), at: AutoMovieArchetypePart.ref("base", "hingeLeftLeaf"), demand: { mount: "base" } },
    hingeRightLeaf: { part: hingeLeaf(), at: AutoMovieArchetypePart.ref("base", "hingeRightLeaf"), demand: { mount: "base" } },
    ...(powderCoat === undefined
      ? {}
      : { powderCoat: { part: powderCoat, at: AutoMovieArchetypePart.ref("base", "powder"), demand: { mount: "base" } } }),
  };
  const baseFrame = AutoMovieArchetypeFrame.part({
    base: "base",
    body: carrier,
    members: baseMembers,
    publish: {
      ports: {
        base: AutoMovieArchetypePart.ref("base", "base"),
        hinge: AutoMovieArchetypePart.ref("base", "hinge"),
      },
      sites: {
        baseGrip: AutoMovieArchetypePart.ref("baseFloor", "baseGrip"),
        pan: AutoMovieArchetypePart.ref("pan", "pan"),
      },
      ...(powder === undefined
        ? {}
        : {
            controls: { worn: { channel: "worn" } },
            rig: {
              channels: [{ id: "worn", unit: "share" as const, range: { least: 0, most: 1 }, rest: 0 }],
            },
          }),
    },
  });
  const base: IAutoMoviePartAssembly =
    powder === undefined
      ? baseFrame
      : {
          ...baseFrame,
          outputs: [{ channel: "worn", factor: -1, to: { type: "look", part: "powderCoat", property: "opacity" } }],
        };

  const lidCarrier = AutoMovieArchetypePart.frame({
    base: port([0, half, axisZ], [-1, 0, 0], [0, 1, 0], "both"),
    rim: port([0, half, 0], [0, 1, 0], [1, 0, 0], "support"),
    cover: port([0, cover, 0], [0, 1, 0], [1, 0, 0], "support"),
    mirror: port([0, AutoMovieArchetypeMeasure.difference(cover, glassThick), 0], [0, 1, 0], [1, 0, 0], "support"),
    tab: port(
      [
        0,
        AutoMovieArchetypeMeasure.difference(tabHeight, AutoMovieArchetypeMeasure.product([0.5, quarter])),
        AutoMovieArchetypeMeasure.sum([tabFoot, AutoMovieArchetypeMeasure.product([0.5, tabDepth])]),
      ],
      [0, 1, 0],
      [1, 0, 0],
      "support",
    ),
    hingeLid: port([AutoMovieArchetypeMeasure.product([-0.5, knuckleWidth]), half, axisZ], [1, 0, 0], [0, 1, 0], "support"),
    hingeLidLeaf: port(
      [0, half, AutoMovieArchetypeMeasure.sum([axisZ, AutoMovieArchetypeMeasure.product([0.5, leaf])])],
      [0, 1, 0],
      [1, 0, 0],
      "support",
    ),
  });
  const lidRim = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius, bore: inner },
      { y: quarter, radius, bore: inner },
    ],
    matter: plastic,
  });
  const lidCover = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius },
      { y: AutoMovieArchetypeMeasure.difference(quarter, chamfer), radius },
      { y: quarter, radius: AutoMovieArchetypeMeasure.difference(radius, chamfer) },
    ],
    matter: plastic,
  });
  const mirror = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: panRadius },
        { y: glassThick, radius: panRadius },
      ],
      matter: { ...matterOf("glass", allocated, colors.glass), roughness: 0 },
    }),
    {
      face: site([0, 0, 0], [0, -1, 0], [1, 0, 0], { type: "round", radius: panRadius }, "glass"),
    },
  );
  const tab = withSites(
    AutoMovieArchetypeBlock.part({ width: tabWidth, height: quarter, depth: tabDepth, matter: plastic }),
    {
      lidTab: site(
        [0, 0, AutoMovieArchetypeMeasure.product([0.5, tabDepth])],
        [0, 0, 1],
        [1, 0, 0],
        { type: "rectangle", width: tabWidth, depth: quarter },
        "plastic",
      ),
    },
  );
  const lid = AutoMovieArchetypeFrame.part({
    base: "lid",
    body: lidCarrier,
    members: {
      lidRim: { part: lidRim, at: AutoMovieArchetypePart.ref("lid", "rim"), demand: { mount: "base" } },
      lidCover: { part: lidCover, at: AutoMovieArchetypePart.ref("lid", "cover"), demand: { mount: "base" } },
      mirror: { part: mirror, at: AutoMovieArchetypePart.ref("lid", "mirror"), demand: { mount: "base" } },
      tab: { part: tab, at: AutoMovieArchetypePart.ref("lid", "tab"), demand: { mount: "base" } },
      hingeLid: { part: rod(knuckleWidth), at: AutoMovieArchetypePart.ref("lid", "hingeLid"), demand: { mount: "base" } },
      hingeLidLeaf: { part: hingeLeaf(), at: AutoMovieArchetypePart.ref("lid", "hingeLidLeaf"), demand: { mount: "base" } },
    },
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("lid", "base") },
      sites: {
        face: AutoMovieArchetypePart.ref("mirror", "face"),
        lidTab: AutoMovieArchetypePart.ref("tab", "lidTab"),
      },
    },
  });
  return AutoMovieArchetypeLeaves.part({
    base: "body",
    body: base,
    leaves: {
      lidHinge: {
        part: lid,
        at: AutoMovieArchetypePart.ref("body", "hinge"),
        demand: { mount: "base" },
        swing: [0, build.opening],
        publish: { sites: { face: "face", lidTab: "lidTab" } },
      },
    },
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("body", "base") },
      sites: {
        baseGrip: AutoMovieArchetypePart.ref("body", "baseGrip"),
        pan: AutoMovieArchetypePart.ref("body", "pan"),
      },
      ...(powder === undefined ? {} : { controls: { worn: AutoMovieArchetypePart.ref("body", "worn") } }),
      ...(totalKg === undefined ? {} : { totalKg }),
    },
  });
}

function handMirror(
  params: AutoMovieArchetypeCompactMirror.IHandMirrorPartParams,
  reference: (typeof AutoMovieArchetypeCompactMirror.REFERENCE)["handMirror"],
  stock: AutoMovieArchetypeCompactMirror.IHandMirrorBuild,
  defaultColors: (typeof AutoMovieArchetypeCompactMirror.COLORS)["handMirror"],
): IAutoMoviePartAssembly {
  const build = { ...stock, ...params.build };
  const colors = { ...defaultColors, ...params.colors };
  const diameter: M = params.diameter ?? reference.diameter;
  const thickness: M = params.thickness ?? reference.thickness;
  const frameWidth: M = params.frameWidth ?? reference.frameWidth;
  const handleLength: M = params.handleLength ?? reference.handleLength;
  const handleWidth: M = params.handleWidth ?? reference.handleWidth;
  const handleThickness: M = params.handleThickness ?? reference.handleThickness;
  const authored: boolean =
    params.diameter !== undefined ||
    params.thickness !== undefined ||
    params.frameWidth !== undefined ||
    params.handleLength !== undefined ||
    params.handleWidth !== undefined ||
    params.handleThickness !== undefined ||
    params.build !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: M | undefined = params.kg ?? (authored ? undefined : reference.mass);
  const radius: M = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const inner: M = AutoMovieArchetypeMeasure.difference(radius, frameWidth);
  const bevel: M = AutoMovieArchetypeMeasure.product([build.bevel, thickness]);
  const cut: M = AutoMovieArchetypeMeasure.difference(radius, bevel);
  const backThickness: M = AutoMovieArchetypeMeasure.product([build.back, thickness]);
  const glassThickness: M = AutoMovieArchetypeMeasure.product([build.glass, thickness]);
  const axis: M = AutoMovieArchetypeMeasure.product([0.5, handleThickness]);
  const root: M = AutoMovieArchetypeMeasure.difference(
    radius,
    AutoMovieArchetypeMeasure.product([0.5, frameWidth]),
  );
  const handleSpan: M = AutoMovieArchetypeMeasure.sum([
    handleLength,
    AutoMovieArchetypeMeasure.product([0.5, frameWidth]),
  ]);
  const gripAt: M = AutoMovieArchetypeMeasure.sum([
    AutoMovieArchetypeMeasure.product([0.5, handleLength]),
    AutoMovieArchetypeMeasure.product([0.5, frameWidth]),
  ]);
  const wood = matterOf("wood", allocated, colors.frame);
  const glassMatter = { ...matterOf("glass", allocated, colors.glass), roughness: 0 };
  const frame = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius: cut, bore: inner },
      { y: bevel, radius, bore: inner },
      { y: AutoMovieArchetypeMeasure.difference(thickness, bevel), radius, bore: inner },
      { y: thickness, radius: cut, bore: inner },
    ],
    matter: wood,
  });
  const back = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius: inner },
      { y: backThickness, radius: inner },
    ],
    matter: wood,
  });
  const glassPart = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: inner },
        { y: glassThickness, radius: inner },
      ],
      matter: glassMatter,
    }),
    {
      face: site([0, glassThickness, 0], [0, 1, 0], [1, 0, 0], { type: "round", radius: inner }, "glass"),
    },
  );
  const handle = withSites(
    AutoMovieArchetypeTaper.oval({
      stations: [
        { y: 0, width: handleWidth, depth: handleThickness },
        { y: handleSpan, width: handleWidth, depth: handleThickness },
      ],
      matter: wood,
    }),
    {
      grip: site(
        [0, gripAt, 0],
        [0, 0, -1],
        [0, 1, 0],
        { type: "span", length: handleLength, radius: axis },
        "wood",
      ),
    },
  );
  const carrier = AutoMovieArchetypePart.frame({
    base: port([0, 0, 0], [0, 1, 0], [1, 0, 0], "both"),
    frame: port([0, 0, 0], [0, 1, 0], [1, 0, 0], "support"),
    back: port([0, 0, 0], [0, 1, 0], [1, 0, 0], "support"),
    glass: port([0, backThickness, 0], [0, 1, 0], [1, 0, 0], "support"),
    handle: port([0, axis, root], [0, 0, 1], [1, 0, 0], "support"),
  });
  return AutoMovieArchetypeFrame.part({
    base: "mirror",
    body: carrier,
    members: {
      frame: { part: frame, at: AutoMovieArchetypePart.ref("mirror", "frame"), demand: { mount: "base" } },
      back: { part: back, at: AutoMovieArchetypePart.ref("mirror", "back"), demand: { mount: "base" } },
      glass: { part: glassPart, at: AutoMovieArchetypePart.ref("mirror", "glass"), demand: { mount: "base" } },
      handle: { part: handle, at: AutoMovieArchetypePart.ref("mirror", "handle"), demand: { mount: "base" } },
    },
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("mirror", "base") },
      sites: {
        face: AutoMovieArchetypePart.ref("glass", "face"),
        grip: AutoMovieArchetypePart.ref("handle", "grip"),
      },
      ...(totalKg === undefined ? {} : { totalKg }),
    },
  });
}
