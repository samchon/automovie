import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import type { AutoMovieArchetypeMirror } from "../../../templates/architecture/AutoMovieArchetypeMirror";
import { MIRROR_CONSTANTS } from "./MIRROR_CONSTANTS";
const { MIRROR_BANDS, MIRROR_BUILD, MIRROR_COLORS, MIRROR_REFERENCE, MIRROR_SIZES, MIRROR_UNITS } = MIRROR_CONSTANTS;

type Dimension = AutoMovieArchetypeMirror.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;

const SILVERED_OPACITY = 1;
const WALL_FRAME_DRAWING = AutoMovieArchetypeFinish.cut({
  unit: "wall",
  stations: [[0, 0], [0.1, 0.08], [0.9, 0.08], [1, 0]],
});
const WOOD_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.05 });

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function solidLeaf(
  shape: Shape,
  material: string,
  color: string,
  share: number,
  options: { readonly opacity?: number; readonly drawing?: IAutoMoviePartLeaf["drawing"] } = {},
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape,
      material,
      color,
      ...(options.opacity === undefined ? {} : { opacity: options.opacity }),
      weight: { type: "allocated", share },
    },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(options.drawing === undefined ? {} : { drawing: options.drawing }),
  });
}

/** Declare a framed mirror on the wall at `Z = 0`, or a cheval mirror standing on the floor. */
export function declareMirrorPart(params: AutoMovieArchetypeMirror.IPartParams): IAutoMoviePartAssembly {
  return params.kind === "wall" ? wallMirror(params) : chevalMirror(params);
}

function wallMirror(params: AutoMovieArchetypeMirror.IWallPartParams): IAutoMoviePartAssembly {
  const usePublished = (params.source ?? "published") === "published";
  const chosen = MIRROR_SIZES.wall[params.size ?? "24x36"];
  const colors = { ...MIRROR_COLORS.wall, ...params.colors };
  const width: M = params.width ?? chosen.width;
  const height: M = params.height ?? chosen.height;
  const bottom: M = params.bottom ?? MIRROR_REFERENCE.wall.bottom;
  const frame: M = params.frame ?? MIRROR_BANDS.wall.frame!.value;
  const offset: M = params.offset ?? MIRROR_BANDS.wall.offset!.value;
  const glass: M = params.glass ?? MIRROR_REFERENCE.wall.glass;
  const mass: M = params.mass ?? MIRROR_REFERENCE.wall.mass;

  const innerW: M = diff(width, mul([2, frame]));
  const innerH: M = diff(height, mul([2, frame]));
  const footY: M = diff(bottom, frame);
  const midY: M = sum([bottom, mul([0.5, innerH])]);
  const outer = AutoMovieArchetypeOutline.rectangle({ width, height, middle: [0, mul([0.5, height])] });
  const hole = AutoMovieArchetypeOutline.rectangle({ width: innerW, height: innerH, middle: [0, sum([frame, mul([0.5, innerH])])] });
  const faceSite = AutoMovieArchetypeContact.pad({
    width: innerW,
    depth: innerH,
    frame: place([0, midY, offset], [0, 0, 1], [1, 0, 0]),
  });

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({
    width: usePublished || params.width !== undefined ? width : undefined,
    height: usePublished || params.height !== undefined ? height : undefined,
    bottom,
    frame: usePublished || params.frame !== undefined ? frame : undefined,
    offset: usePublished || params.offset !== undefined ? offset : undefined,
    glass,
    mass,
  })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const reqMirror = (key: string) =>
    AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, `The specimen has a ${key}.`, { open: "minimum", required: true as const });
  const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [
    { terms: { width: 1, frame: -2 }, minimum: 0, open: "minimum", reason: "The frame leaves a glass to look into." },
    { terms: { height: 1, frame: -2 }, minimum: 0, open: "minimum", reason: "The frame leaves a glass to look into." },
    { terms: { bottom: 1, frame: -1 }, minimum: 0, reason: "The frame hangs above the floor." },
    { terms: { offset: 1, glass: -1 }, minimum: 0, reason: "The glass lies within its frame's depth." },
  ];

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "mirror",
      units: MIRROR_UNITS,
      fixed: numeric,
      choices: {
        source: {
          value: usePublished ? "published" : "specimen",
          options: {
            published: {},
            specimen: {
              limits: {
                width: reqMirror("width"),
                height: reqMirror("height"),
                frame: reqMirror("frame"),
                offset: reqMirror("offset"),
              },
              ...(params.size !== undefined
                ? { choices: { size: { value: params.size, options: { none: {} } } } }
                : {}),
            },
          },
        },
      },
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive("m", "The frame has a width."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "The frame has a height."),
        bottom: AutoMovieArchetypeDraw.limitPositive("m", "The glass hangs above the floor."),
        frame: AutoMovieArchetypeDraw.limitPositive("m", "The frame surrounds the glass."),
        offset: AutoMovieArchetypeDraw.limitPositive("m", "The face stands off the wall."),
        glass: AutoMovieArchetypeDraw.limitPositive("m", "The pane has a thickness."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "The mirror has a mass."),
      },
      constraints,
    }),
    uses: {
      frame: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: place([0, 0, 0]), accepts: "both" },
            surround: { frame: place([0, footY, 0], [0, 0, 1], [1, 0, 0]), accepts: "support" },
            glass: { frame: place([0, midY, diff(offset, mul([0.5, glass]))]), accepts: "support" },
            face: { frame: faceSite.frame, accepts: "support" },
          },
          { face: faceSite },
        ),
      ),
      surround: AutoMovieArchetypePart.use(
        solidLeaf(
          { type: "extrusion", outer, holes: [hole], depth: offset },
          "stainlessSteel",
          colors.frame,
          1,
          { drawing: params.drawings?.["body-frame"] ?? WALL_FRAME_DRAWING },
        ),
      ),
      glass: AutoMovieArchetypePart.use(
        solidLeaf(
          { type: "box", width: innerW, height: innerH, depth: glass },
          "glass",
          colors.glass,
          5,
          { opacity: SILVERED_OPACITY, drawing: params.drawings?.["body-glass"] },
        ),
      ),
    },
    joins: {
      surround: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "surround"), AutoMovieArchetypePart.ref("surround", "origin")),
      glass: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "glass"), AutoMovieArchetypePart.ref("glass", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      face: AutoMovieArchetypePart.ref("frame", "face"),
    },
    sites: {
      face: AutoMovieArchetypePart.ref("frame", "face"),
    },
    totalKg: mass,
  });
}

function chevalMirror(params: AutoMovieArchetypeMirror.IChevalPartParams): IAutoMoviePartAssembly {
  const usePublished = (params.source ?? "published") === "published";
  const build = { ...MIRROR_BUILD, ...params.build };
  const colors = { ...MIRROR_COLORS.cheval, ...params.colors };
  const width: M = params.width ?? MIRROR_BANDS.cheval.width!.value;
  const height: M = params.height ?? MIRROR_BANDS.cheval.height!.value;
  const depth: M = params.depth ?? MIRROR_BANDS.cheval.depth!.value;
  const panel: M = params.panel ?? MIRROR_REFERENCE.cheval.panel;
  const foot: M = params.foot ?? MIRROR_REFERENCE.cheval.foot;
  const post: M = params.post ?? panel;
  const pivot: M = params.pivot ?? mul([0.5, sum([height, foot])]);
  const glass: M = params.glass ?? MIRROR_REFERENCE.cheval.glass;
  const mass: M = params.mass ?? MIRROR_REFERENCE.cheval.mass;
  const tilt = params.tilt;

  const halfW: M = mul([0.5, width]);
  const halfPanel: M = mul([0.5, panel]);
  const edge: M = diff(halfW, sum([post, build.play]));
  const across: M = mul([2, edge]);
  const boardDepth: M = diff(panel, glass);
  const panelH: M = diff(height, foot);
  const panelMidY: M = sum([foot, mul([0.5, panelH])]);
  const railLen: M = diff(width, mul([2, post]));
  const railR: M = mul([build.rail, mul([0.5, foot])]);
  const pinR: M = mul([build.pin, halfPanel]);
  const pinLen: M = sum([mul([0.5, post]), build.play]);
  const postH: M = diff(sum([pivot, mul([0.5, post])]), foot);

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    rail: { frame: place([diff(post, halfW), mul([0.5, foot]), 0], [1, 0, 0], [0, 1, 0]), accepts: "support" },
    panel: { frame: place([0, pivot, 0], [1, 0, 0], [0, 1, 0]), accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    rail: AutoMovieArchetypePart.use(
      solidLeaf(
        { type: "tube", stations: [{ y: 0, outer: railR }, { y: railLen, outer: railR }] },
        "beech",
        colors.wood,
        0.6,
        { drawing: params.drawings?.["body-rail"] },
      ),
    ),
  };
  const joins: Record<string, IAutoMoviePartFixed | ReturnType<typeof AutoMovieArchetypePart.hinge>> = {
    rail: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "rail"), AutoMovieArchetypePart.ref("rail", "origin")),
  };
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const cx: M = mul([sign, diff(halfW, mul([0.5, post]))]);
    framePorts[`${side}Foot`] = { frame: place([cx, mul([0.5, foot]), 0]), accepts: "support" };
    framePorts[`${side}Post`] = { frame: place([cx, sum([foot, mul([0.5, postH])]), 0]), accepts: "support" };
    framePorts[`${side}Pin`] = {
      frame: place([sign === 1 ? edge : diff(mul([0.5, post]), halfW), pivot, 0], [1, 0, 0], [0, 1, 0]),
      accepts: "support",
    };
    uses[`${side}Foot`] = AutoMovieArchetypePart.use(
      solidLeaf({ type: "box", width: post, height: foot, depth }, "beech", colors.wood, 0.5, { drawing: WOOD_DRAWING }),
    );
    uses[`${side}Post`] = AutoMovieArchetypePart.use(
      solidLeaf({ type: "box", width: post, height: postH, depth: panel }, "beech", colors.wood, 0.8, { drawing: WOOD_DRAWING }),
    );
    uses[`${side}Pin`] = AutoMovieArchetypePart.use(
      solidLeaf({ type: "tube", stations: [{ y: 0, outer: pinR }, { y: pinLen, outer: pinR }] }, "steel", colors.iron, 0.02),
    );
    joins[`${side}Foot`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${side}Foot`), AutoMovieArchetypePart.ref(`${side}Foot`, "origin"));
    joins[`${side}Post`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${side}Post`), AutoMovieArchetypePart.ref(`${side}Post`, "origin"));
    joins[`${side}Pin`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${side}Pin`), AutoMovieArchetypePart.ref(`${side}Pin`, "origin"));
  }
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts));

  const faceSite = AutoMovieArchetypeContact.pad({
    width: across,
    depth: panelH,
    frame: place([0, diff(panelMidY, pivot), halfPanel], [0, 0, 1], [1, 0, 0]),
  });
  const panelKey = tilt === undefined ? "panel" : "tilt";
  const panelAssembly = AutoMovieArchetypePart.assemble({
    base: "mount",
    uses: {
      mount: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            pivot: { frame: place([0, 0, 0], [1, 0, 0], [0, 1, 0]), accepts: "base" },
            board: { frame: place([0, diff(panelMidY, pivot), mul([-0.5, glass])]), accepts: "support" },
            glass: { frame: place([0, diff(panelMidY, pivot), diff(halfPanel, mul([0.5, glass]))]), accepts: "support" },
            face: { frame: faceSite.frame, accepts: "support" },
          },
          { face: faceSite },
        ),
      ),
      board: AutoMovieArchetypePart.use(
        solidLeaf({ type: "box", width: across, height: panelH, depth: boardDepth }, "birch", colors.wood, 3, { drawing: WOOD_DRAWING }),
      ),
      glass: AutoMovieArchetypePart.use(
        solidLeaf({ type: "box", width: across, height: panelH, depth: glass }, "glass", colors.glass, 4, { opacity: SILVERED_OPACITY }),
      ),
    },
    joins: {
      board: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "board"), AutoMovieArchetypePart.ref("board", "origin")),
      glass: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "glass"), AutoMovieArchetypePart.ref("glass", "origin")),
    },
    ports: {
      pivot: AutoMovieArchetypePart.ref("mount", "pivot"),
      face: AutoMovieArchetypePart.ref("mount", "face"),
    },
    sites: {
      face: AutoMovieArchetypePart.ref("mount", "face"),
    },
  });
  uses[panelKey] = AutoMovieArchetypePart.use(panelAssembly);
  joins[panelKey] =
    tilt === undefined
      ? AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "panel"), AutoMovieArchetypePart.ref(panelKey, "pivot"))
      : AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "panel"), AutoMovieArchetypePart.ref(panelKey, "pivot"), [mul([-1, tilt]), tilt]);

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({
    width: usePublished || params.width !== undefined ? width : undefined,
    height: usePublished || params.height !== undefined ? height : undefined,
    depth: usePublished || params.depth !== undefined ? depth : undefined,
    panel, foot, post: params.post, pivot: params.pivot, glass, mass, tilt,
  })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const reqCheval = (key: string) =>
    AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, `The specimen has a ${key}.`, { open: "minimum", required: true as const });
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    width: AutoMovieArchetypeDraw.limitPositive("m", "The stand has a width."),
    height: AutoMovieArchetypeDraw.limitPositive("m", "The stand has a height."),
    depth: AutoMovieArchetypeDraw.limitPositive("m", "The feet have a depth."),
    panel: AutoMovieArchetypeDraw.limitPositive("m", "The panel has a thickness."),
    foot: AutoMovieArchetypeDraw.limitPositive("m", "The feet have a height."),
    glass: AutoMovieArchetypeDraw.limitPositive("m", "The pane has a thickness."),
    mass: AutoMovieArchetypeDraw.limitPositive("kg", "The mirror has a mass."),
    ...(params.post === undefined ? {} : { post: AutoMovieArchetypeDraw.limitPositive("m", "The posts have a width.") }),
    ...(params.pivot === undefined ? {} : { pivot: AutoMovieArchetypeDraw.limitPositive("m", "The pins stand above the floor.") }),
    ...(tilt === undefined ? {} : { tilt: AutoMovieArchetypeDraw.limitPositive("degrees", "The panel tilts about its pins.") }),
  };
  const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [
    {
      terms: params.post !== undefined ? { width: 1, post: -2 } : { width: 1, panel: -2 },
      minimum: { operator: "*", left: 2, right: build.play },
      open: "minimum",
      reason: "The two posts leave room for a glass between them.",
    },
    { terms: { depth: 1, panel: -1 }, minimum: 0, reason: "The feet reach before and behind the panel." },
    { terms: { height: 1, foot: -1 }, minimum: 0, open: "minimum", reason: "The panel stands over its feet." },
    { terms: { panel: 1, glass: -1 }, minimum: 0, open: "minimum", reason: "The glass has a board behind it." },
    ...(params.pivot === undefined
      ? []
      : [
          { terms: { pivot: 1, foot: -1 }, minimum: 0, open: "minimum" as const, reason: "The panel hangs on pins over its lower edge." },
          { terms: { height: 1, pivot: -1 }, minimum: 0, open: "minimum" as const, reason: "The panel hangs on pins under its upper edge." },
        ]),
  ];

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "mirror",
      units: MIRROR_UNITS,
      fixed: numeric,
      choices: {
        source: {
          value: usePublished ? "published" : "specimen",
          options: {
            published: {},
            specimen: {
              limits: {
                width: reqCheval("width"),
                height: reqCheval("height"),
                depth: reqCheval("depth"),
              },
            },
          },
        },
      },
      limits,
      constraints,
    }),
    uses,
    joins,
    ...(tilt === undefined ? {} : { controls: { tilt: { joint: "tilt" } } }),
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      face: AutoMovieArchetypePart.ref(panelKey, "face"),
    },
    sites: {
      face: AutoMovieArchetypePart.ref(panelKey, "face"),
    },
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [["leftFoot", "rightFoot"], ["leftPost", "rightPost"], ["leftPin", "rightPin"]],
        }),
      ],
    },
    totalKg: mass,
  });
}
