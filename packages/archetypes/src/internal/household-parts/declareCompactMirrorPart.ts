import type {
  IAutoMovieColor,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";
import { AutoMovieArchetypeBlock } from "../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeMeasure } from "../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeTaper } from "../../primitives/shapes/AutoMovieArchetypeTaper";
import { AutoMovieArchetypeTurned } from "../../primitives/shapes/AutoMovieArchetypeTurned";
import { AutoMovieArchetypeFrame } from "../../templates/mechanisms/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeLeaves } from "../../templates/mechanisms/AutoMovieArchetypeLeaves";
import { COMPACT_MIRROR_COLORS } from "../compact-mirror/COMPACT_MIRROR_COLORS";
import { HAND_MIRROR_BUILD } from "../compact-mirror/HAND_MIRROR_BUILD";
import { ownSizes } from "../object-parts/ownSizes";
import { matterOf, port, site, withSites, type M } from "./partKit";

/** A shut compact on its base, or a hand mirror on its back with its handle toward `+Z`. */
export function declareCompactMirrorPart(
  params: AutoMovieArchetypeCompactMirror.IPartParams,
  reference: typeof AutoMovieArchetypeCompactMirror.REFERENCE,
  builds: typeof AutoMovieArchetypeCompactMirror.BUILDS,
): IAutoMoviePartAssembly {
  return params.kind === "handMirror"
    ? handMirror(params, reference.handMirror, builds.handMirror)
    : compact(params, reference.clamshellCompact, builds.clamshellCompact);
}

function compact(
  params: AutoMovieArchetypeCompactMirror.ICompactPartParams,
  reference: (typeof AutoMovieArchetypeCompactMirror.REFERENCE)["clamshellCompact"],
  stock: AutoMovieArchetypeCompactMirror.IClamshellBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build = { ...stock, ...params.build };
  const colors = { ...COMPACT_MIRROR_COLORS.clamshellCompact, ...params.colors };
  const { diameter, thickness } = size;
  const { knuckle } = build;
  const radius: M = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const half: M = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const quarter: M = AutoMovieArchetypeMeasure.product([0.25, thickness]);
  const chamfer: M = AutoMovieArchetypeMeasure.product([build.chamfer, thickness]);
  const inner: M = AutoMovieArchetypeMeasure.difference(radius, AutoMovieArchetypeMeasure.product([2, chamfer]));
  const panRadius: M = AutoMovieArchetypeMeasure.difference(radius, AutoMovieArchetypeMeasure.product([3, chamfer]));
  const panHeight: M = AutoMovieArchetypeMeasure.product([build.pan, thickness]);
  const glass: M = AutoMovieArchetypeMeasure.product([build.glass, thickness]);
  const cover: M = AutoMovieArchetypeMeasure.product([0.75, thickness]);
  const axisZ: M = AutoMovieArchetypeMeasure.product(
    [-1, AutoMovieArchetypeMeasure.sum([radius, AutoMovieArchetypeMeasure.product([knuckle.behind, chamfer])])],
  );
  const leafFront: M = AutoMovieArchetypeMeasure.product(
    [AutoMovieArchetypeMeasure.difference(knuckle.leaf, 1), radius],
  );
  const leaf: M = AutoMovieArchetypeMeasure.difference(leafFront, axisZ);
  const knuckleWidth: M = AutoMovieArchetypeMeasure.product([knuckle.width, radius]);
  const apart: M = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.sum([knuckle.width, knuckle.play]),
    radius,
  ]);
  const tabWidth: M = AutoMovieArchetypeMeasure.product([build.tab, diameter]);
  const tabDepth: M = AutoMovieArchetypeMeasure.product([build.tabDepth, thickness]);
  const tabFoot: M = AutoMovieArchetypeMeasure.product(
    [AutoMovieArchetypeMeasure.difference(1, build.tabRoot), radius],
  );
  const tabHeight: M = AutoMovieArchetypeMeasure.product([0.625, thickness]);

  const plastic = matterOf("plastic", kg, colors.case);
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
        { type: "round", radius: AutoMovieArchetypeMeasure.difference(radius, chamfer) },
        { along: [1, 0, 0], material: "plastic" },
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
      matter: matterOf("plastic", kg, colors.pan),
    }),
    {
      pan: site(
        [0, panHeight, 0],
        [0, 1, 0],
        { type: "round", radius: panRadius },
        { along: [1, 0, 0], material: "plastic" },
      ),
    },
  );
  const powder = params.powder;
  const powderCoat = powder === undefined
    ? undefined
    : AutoMovieArchetypeTurned.solid({
        stations: [
          { y: 0, radius: panRadius },
          { y: panHeight, radius: panRadius },
        ],
        matter: {
          weight: { type: "drawing" },
          baseColor: {
            r: powder.r,
            g: powder.g,
            b: powder.b,
            a: 1,
            hex: null,
          } satisfies IAutoMovieColor,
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
  // A rod mounted along `+X` has its bottom at its port and rises along the axis.
  const hingeLeft = rod(knuckleWidth);
  const hingeRight = rod(knuckleWidth);
  const hingeLid = rod(knuckleWidth);
  const hingeLeaf = (): IAutoMoviePartLeaf =>
    AutoMovieArchetypeBlock.part({
      width: knuckleWidth,
      height: chamfer,
      depth: leaf,
      matter: plastic,
    });
  const baseFloorAt = port([0, 0, 0], [0, 1, 0], [1, 0, 0], "support");
  const carrier = AutoMovieArchetypePart.frame({
    base: port([0, 0, 0], [0, 1, 0], [1, 0, 0], "both"),
    hinge: port([0, half, axisZ], [-1, 0, 0], [0, 1, 0], "both"),
    floor: baseFloorAt,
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
        AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([-1, apart]), AutoMovieArchetypeMeasure.product([-0.5, knuckleWidth])]),
        half,
        axisZ,
      ],
      [1, 0, 0],
      [0, 1, 0],
      "support",
    ),
    hingeLeftLeaf: port(
      [apart, AutoMovieArchetypeMeasure.difference(half, chamfer), AutoMovieArchetypeMeasure.sum([axisZ, AutoMovieArchetypeMeasure.product([0.5, leaf])])],
      [0, 1, 0],
      [1, 0, 0],
      "support",
    ),
    hingeRightLeaf: port(
      [AutoMovieArchetypeMeasure.product([-1, apart]), AutoMovieArchetypeMeasure.difference(half, chamfer), AutoMovieArchetypeMeasure.sum([axisZ, AutoMovieArchetypeMeasure.product([0.5, leaf])])],
      [0, 1, 0],
      [1, 0, 0],
      "support",
    ),
  });
  const baseMembers: Record<string, {
    readonly part: IAutoMoviePartLeaf;
    readonly at: IAutoMoviePartRef;
    readonly demand: { readonly mount: string };
  }> = {
    baseFloor: { part: baseFloor, at: AutoMovieArchetypePart.ref("base", "floor"), demand: { mount: "base" } },
    baseRim: { part: baseRim, at: AutoMovieArchetypePart.ref("base", "rim"), demand: { mount: "base" } },
    pan: { part: pan, at: AutoMovieArchetypePart.ref("base", "pan"), demand: { mount: "base" } },
    hingeLeft: {
      part: hingeLeft,
      at: AutoMovieArchetypePart.ref("base", "hingeLeft"),
      demand: { mount: "base" },
    },
    hingeRight: {
      part: hingeRight,
      at: AutoMovieArchetypePart.ref("base", "hingeRight"),
      demand: { mount: "base" },
    },
    hingeLeftLeaf: {
      part: hingeLeaf(),
      at: AutoMovieArchetypePart.ref("base", "hingeLeftLeaf"),
      demand: { mount: "base" },
    },
    hingeRightLeaf: {
      part: hingeLeaf(),
      at: AutoMovieArchetypePart.ref("base", "hingeRightLeaf"),
      demand: { mount: "base" },
    },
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
              channels: [{
                id: "worn",
                unit: "share" as const,
                range: { least: 0, most: 1 },
                rest: 0,
              }],
            },
          }),
    },
  });
  const base: IAutoMoviePartAssembly = powder === undefined
    ? baseFrame
    : {
        ...baseFrame,
        outputs: [{
          channel: "worn",
          factor: -1,
          to: { type: "look", part: "powderCoat", property: "opacity" },
        }],
      };

  const lidCarrier = AutoMovieArchetypePart.frame({
    base: port([0, half, axisZ], [-1, 0, 0], [0, 1, 0], "both"),
    rim: port([0, half, 0], [0, 1, 0], [1, 0, 0], "support"),
    cover: port([0, cover, 0], [0, 1, 0], [1, 0, 0], "support"),
    mirror: port([0, AutoMovieArchetypeMeasure.difference(cover, glass), 0], [0, 1, 0], [1, 0, 0], "support"),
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
        { y: glass, radius: panRadius },
      ],
      matter: { ...matterOf("glass", kg, colors.glass), roughness: 0 },
    }),
    {
      face: site(
        [0, 0, 0],
        [0, -1, 0],
        { type: "round", radius: panRadius },
        {
          along: [1, 0, 0],
          material: "glass",
          width: AutoMovieArchetypeMeasure.product([2, panRadius]),
          depth: AutoMovieArchetypeMeasure.product([2, panRadius]),
        },
      ),
    },
  );
  const tab = withSites(
    AutoMovieArchetypeBlock.part({
      width: tabWidth,
      height: quarter,
      depth: tabDepth,
      matter: plastic,
    }),
    {
      lidTab: site(
        [0, 0, AutoMovieArchetypeMeasure.product([0.5, tabDepth])],
        [0, 0, 1],
        { type: "rectangle", width: tabWidth, depth: quarter },
        { along: [1, 0, 0], material: "plastic" },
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
      hingeLid: { part: hingeLid, at: AutoMovieArchetypePart.ref("lid", "hingeLid"), demand: { mount: "base" } },
      hingeLidLeaf: {
        part: hingeLeaf(),
        at: AutoMovieArchetypePart.ref("lid", "hingeLidLeaf"),
        demand: { mount: "base" },
      },
    },
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("lid", "base") },
      sites: {
        face: AutoMovieArchetypePart.ref("mirror", "face"),
        lidTab: AutoMovieArchetypePart.ref("tab", "lidTab"),
      },
    },
  });
  const assembly = AutoMovieArchetypeLeaves.part({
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
      ...(powder === undefined
        ? {}
        : { controls: { worn: AutoMovieArchetypePart.ref("body", "worn") } }),
      ...(kg === undefined ? {} : { totalKg: kg }),
    },
  });
  return assembly;
}

/** A round frame with a back and a glass in it, and a handle of oval section. */
function handMirror(
  params: AutoMovieArchetypeCompactMirror.IHandMirrorPartParams,
  reference: (typeof AutoMovieArchetypeCompactMirror.REFERENCE)["handMirror"],
  stock: AutoMovieArchetypeCompactMirror.IHandMirrorBuild,
): IAutoMoviePartAssembly {
  const build = { ...HAND_MIRROR_BUILD, ...stock, ...params.build };
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const colors = { ...COMPACT_MIRROR_COLORS.handMirror, ...params.colors };
  const { diameter, thickness, frameWidth, handleLength, handleWidth, handleThickness } = size;
  const radius: M = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const inner: M = AutoMovieArchetypeMeasure.difference(radius, frameWidth);
  const bevel: M = AutoMovieArchetypeMeasure.product([build.bevel, thickness]);
  const cut: M = AutoMovieArchetypeMeasure.difference(radius, bevel);
  const backThickness: M = AutoMovieArchetypeMeasure.product([build.back, thickness]);
  const glassThickness: M = AutoMovieArchetypeMeasure.product([build.glass, thickness]);
  const axis: M = AutoMovieArchetypeMeasure.product([0.5, handleThickness]);
  const root: M = AutoMovieArchetypeMeasure.difference(radius, AutoMovieArchetypeMeasure.product([0.5, frameWidth]));
  const handleSpan: M = AutoMovieArchetypeMeasure.sum([handleLength, AutoMovieArchetypeMeasure.product([0.5, frameWidth])]);
  const gripAt: M = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, handleLength]), AutoMovieArchetypeMeasure.product([0.5, frameWidth])]);
  const wood = matterOf("wood", kg, colors.frame);
  const glass = { ...matterOf("glass", kg, colors.glass), roughness: 0 };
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
      matter: glass,
    }),
    {
      face: site(
        [0, glassThickness, 0],
        [0, 1, 0],
        { type: "round", radius: inner },
        {
          along: [1, 0, 0],
          material: "glass",
          width: AutoMovieArchetypeMeasure.product([2, inner]),
          depth: AutoMovieArchetypeMeasure.product([2, inner]),
        },
      ),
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
        { type: "span", length: handleLength, radius: axis },
        { along: [0, 1, 0], material: "wood" },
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
      ...(kg === undefined ? {} : { totalKg: kg }),
    },
  });
}
