import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeLoft,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeCase } from "../../../primitives/shapes/AutoMovieArchetypeCase";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Direction = readonly [number, number, number];
type Point3 = { readonly x: M; readonly y: M; readonly z: M };
type Side = "+u" | "-u" | "+v" | "-v";

/** An open box of a floor leaf and a wall leaf, with six face ports, floor port and three sites. */
export function declareCaseOpen(input: AutoMovieArchetypeCase.IOpen): IAutoMoviePartAssembly {
  const openFace: AutoMovieArchetypeCase.Face = input.open === undefined ? "top" : input.open;
  const halfW: M = AutoMovieArchetypeMeasure.product([0.5, input.width]);
  const halfH: M = AutoMovieArchetypeMeasure.product([0.5, input.height]);
  const halfD: M = AutoMovieArchetypeMeasure.product([0.5, input.depth]);
  const negHalfW: M = AutoMovieArchetypeMeasure.product([-0.5, input.width]);
  const negHalfD: M = AutoMovieArchetypeMeasure.product([-0.5, input.depth]);
  const du: M = openFace === "left" || openFace === "right" ? input.depth : input.width;
  const dv: M = openFace === "top" || openFace === "bottom" ? input.depth : input.height;
  const halfU: M = AutoMovieArchetypeMeasure.product([0.5, du]);
  const halfV: M = AutoMovieArchetypeMeasure.product([0.5, dv]);
  const leftU: M = AutoMovieArchetypeMeasure.product([-1, halfU]);
  const leftV: M = AutoMovieArchetypeMeasure.product([-1, halfV]);
  const point = (u: M, v: M, s: M): Point3 => {
    if (openFace === "top" || openFace === "bottom") return { x: u, y: s, z: v };
    if (openFace === "front" || openFace === "back") {
      return { x: u, y: AutoMovieArchetypeMeasure.sum([halfH, v]), z: s };
    }
    return { x: s, y: AutoMovieArchetypeMeasure.sum([halfH, v]), z: u };
  };
  const place = (u: M, v: M, s: M): readonly [M, M, M] => {
    const p = point(u, v, s);
    return [p.x, p.y, p.z];
  };
  const rect = (width: M, depth: M, station: M): readonly Point3[] => {
    const a: M = AutoMovieArchetypeMeasure.product([0.5, width]);
    const b: M = AutoMovieArchetypeMeasure.product([0.5, depth]);
    const na: M = AutoMovieArchetypeMeasure.product([-0.5, width]);
    const nb: M = AutoMovieArchetypeMeasure.product([-0.5, depth]);
    return [
      point(na, nb, station),
      point(a, nb, station),
      point(a, b, station),
      point(na, b, station),
    ];
  };
  const floorLow = (): M => {
    switch (openFace) {
      case "top": return 0;
      case "bottom": return AutoMovieArchetypeMeasure.difference(input.height, input.floor);
      case "front": return negHalfD;
      case "back": return AutoMovieArchetypeMeasure.difference(halfD, input.floor);
      case "left": return negHalfW;
      case "right": return AutoMovieArchetypeMeasure.difference(halfW, input.floor);
    }
  };
  const floorHigh = (): M => {
    switch (openFace) {
      case "top": return input.floor;
      case "bottom": return input.height;
      case "front": return AutoMovieArchetypeMeasure.sum([negHalfD, input.floor]);
      case "back": return halfD;
      case "left": return AutoMovieArchetypeMeasure.sum([negHalfW, input.floor]);
      case "right": return halfW;
    }
  };
  const wallLow = (): M => {
    switch (openFace) {
      case "top": return input.floor;
      case "bottom": return 0;
      case "front": return AutoMovieArchetypeMeasure.sum([negHalfD, input.floor]);
      case "back": return negHalfD;
      case "left": return AutoMovieArchetypeMeasure.sum([negHalfW, input.floor]);
      case "right": return negHalfW;
    }
  };
  const wallHigh = (): M => {
    switch (openFace) {
      case "top": return input.height;
      case "bottom": return AutoMovieArchetypeMeasure.difference(input.height, input.floor);
      case "front": return halfD;
      case "back": return AutoMovieArchetypeMeasure.difference(halfD, input.floor);
      case "left": return halfW;
      case "right": return AutoMovieArchetypeMeasure.difference(halfW, input.floor);
    }
  };
  const floorOuterStation = (): M => {
    switch (openFace) {
      case "top": return 0;
      case "bottom": return input.height;
      case "front": return negHalfD;
      case "back": return halfD;
      case "left": return negHalfW;
      case "right": return halfW;
    }
  };
  const floorInnerStation = (): M => {
    switch (openFace) {
      case "top": return input.floor;
      case "bottom": return AutoMovieArchetypeMeasure.difference(input.height, input.floor);
      case "front": return AutoMovieArchetypeMeasure.sum([negHalfD, input.floor]);
      case "back": return AutoMovieArchetypeMeasure.difference(halfD, input.floor);
      case "left": return AutoMovieArchetypeMeasure.sum([negHalfW, input.floor]);
      case "right": return AutoMovieArchetypeMeasure.difference(halfW, input.floor);
    }
  };
  const openStation = (): M => {
    switch (openFace) {
      case "top": return input.height;
      case "bottom": return 0;
      case "front": return halfD;
      case "back": return negHalfD;
      case "left": return halfW;
      case "right": return negHalfW;
    }
  };
  const sideOf = (face: AutoMovieArchetypeCase.Face): Side | undefined => {
    if (openFace === "top" || openFace === "bottom") {
      if (face === "left") return "+u";
      if (face === "right") return "-u";
      if (face === "front") return "+v";
      if (face === "back") return "-v";
      return undefined;
    }
    if (openFace === "front" || openFace === "back") {
      if (face === "left") return "+u";
      if (face === "right") return "-u";
      if (face === "top") return "+v";
      if (face === "bottom") return "-v";
      return undefined;
    }
    if (face === "front") return "+u";
    if (face === "back") return "-u";
    if (face === "top") return "+v";
    if (face === "bottom") return "-v";
    return undefined;
  };
  const without = input.without;
  const missing: Side | undefined = without === undefined ? undefined : sideOf(without);
  const freeLowU: M = missing === "-u" ? leftU : AutoMovieArchetypeMeasure.sum([leftU, input.wall]);
  const freeHighU: M = missing === "+u" ? halfU : AutoMovieArchetypeMeasure.difference(halfU, input.wall);
  const freeLowV: M = missing === "-v" ? leftV : AutoMovieArchetypeMeasure.sum([leftV, input.wall]);
  const freeHighV: M = missing === "+v" ? halfV : AutoMovieArchetypeMeasure.difference(halfV, input.wall);
  const freeU: M = AutoMovieArchetypeMeasure.difference(freeHighU, freeLowU);
  const freeV: M = AutoMovieArchetypeMeasure.difference(freeHighV, freeLowV);
  const centerU: M =
    missing === "+u"
      ? AutoMovieArchetypeMeasure.product([0.5, input.wall])
      : missing === "-u"
        ? AutoMovieArchetypeMeasure.product([-0.5, input.wall])
        : 0;
  const centerV: M =
    missing === "+v"
      ? AutoMovieArchetypeMeasure.product([0.5, input.wall])
      : missing === "-v"
        ? AutoMovieArchetypeMeasure.product([-0.5, input.wall])
        : 0;
  const uSection = (side: Side, station: M): readonly Point3[] => {
    const wall = input.wall;
    const right = halfU;
    const left = leftU;
    const far = halfV;
    const near = leftV;
    const rightIn = AutoMovieArchetypeMeasure.difference(right, wall);
    const leftIn = AutoMovieArchetypeMeasure.sum([left, wall]);
    const farIn = AutoMovieArchetypeMeasure.difference(far, wall);
    const nearIn = AutoMovieArchetypeMeasure.sum([near, wall]);
    const pairs: readonly (readonly [M, M])[] =
      side === "+v"
        ? [
            [left, near], [right, near], [right, far], [rightIn, far],
            [rightIn, nearIn], [leftIn, nearIn], [leftIn, far], [left, far],
          ]
        : side === "-v"
          ? [
              [right, near], [right, far], [left, far], [left, near],
              [leftIn, near], [leftIn, farIn], [rightIn, farIn], [rightIn, near],
            ]
          : side === "+u"
            ? [
                [left, near], [right, near], [right, nearIn], [leftIn, nearIn],
                [leftIn, farIn], [right, farIn], [right, far], [left, far],
              ]
            : [
                [right, far], [left, far], [left, farIn], [rightIn, farIn],
                [rightIn, nearIn], [left, nearIn], [left, near], [right, near],
              ];
    return pairs.map(([u, v]) => point(u, v, station));
  };
  const floorShape: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeLoft, string> = {
    type: "loft",
    outer: [rect(du, dv, floorLow()), rect(du, dv, floorHigh())],
  };
  const twiceWall: M = AutoMovieArchetypeMeasure.sum([input.wall, input.wall]);
  const wallShape: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeLoft, string> =
    missing === undefined
      ? {
          type: "loft",
          outer: [rect(du, dv, wallLow()), rect(du, dv, wallHigh())],
          inner: [
            rect(AutoMovieArchetypeMeasure.difference(du, twiceWall), AutoMovieArchetypeMeasure.difference(dv, twiceWall), wallLow()),
            rect(AutoMovieArchetypeMeasure.difference(du, twiceWall), AutoMovieArchetypeMeasure.difference(dv, twiceWall), wallHigh()),
          ],
          closed: true,
        }
      : {
          type: "loft",
          outer: [uSection(missing, wallLow()), uSection(missing, wallHigh())],
        };
  const openOut: Direction =
    openFace === "top" ? [0, 1, 0]
      : openFace === "bottom" ? [0, -1, 0]
        : openFace === "front" ? [0, 0, 1]
          : openFace === "back" ? [0, 0, -1]
            : openFace === "left" ? [1, 0, 0]
              : [-1, 0, 0];
  const restOut: Direction =
    openFace === "top" ? [0, -1, 0]
      : openFace === "bottom" ? [0, 1, 0]
        : openFace === "front" ? [0, 0, -1]
          : openFace === "back" ? [0, 0, 1]
            : openFace === "left" ? [-1, 0, 0]
              : [1, 0, 0];
  const openAlong: Direction = openFace === "left" || openFace === "right"
    ? [0, 0, 1]
    : [1, 0, 0];
  const restOrigin = place(0, 0, floorOuterStation());
  const insidePoint = place(centerU, centerV, floorInnerStation());
  const mouthPoint = place(centerU, centerV, openStation());
  const restSite: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string> = {
    frame: { type: "facing", xyz: restOrigin, out: restOut, along: openAlong },
    surface: { type: "rectangle", width: du, depth: dv },
    width: du,
    depth: dv,
  };
  const insideSite: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string> = {
    frame: { type: "facing", xyz: insidePoint, out: openOut, along: openAlong },
    surface: { type: "rectangle", width: freeU, depth: freeV },
    width: freeU,
    depth: freeV,
  };
  const mouthSite: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string> = {
    frame: { type: "facing", xyz: mouthPoint, out: openOut, along: openAlong },
    surface: { type: "rectangle", width: freeU, depth: freeV },
    width: freeU,
    depth: freeV,
  };
  const frames: Readonly<Record<AutoMovieArchetypeCase.Face, {
    readonly xyz: readonly [M, M, M];
    readonly out: Direction;
    readonly along: Direction;
  }>> = {
    bottom: { xyz: [0, 0, 0], out: [0, -1, 0], along: [1, 0, 0] },
    top: { xyz: [0, input.height, 0], out: [0, 1, 0], along: [1, 0, 0] },
    front: { xyz: [0, halfH, halfD], out: [0, 0, 1], along: [1, 0, 0] },
    back: { xyz: [0, halfH, negHalfD], out: [0, 0, -1], along: [1, 0, 0] },
    left: { xyz: [halfW, halfH, 0], out: [1, 0, 0], along: [0, 0, 1] },
    right: { xyz: [negHalfW, halfH, 0], out: [-1, 0, 0], along: [0, 0, 1] },
  };
  const baseOut: Readonly<Record<AutoMovieArchetypeCase.Face, Direction>> = {
    bottom: [0, 1, 0],
    top: [0, -1, 0],
    front: [0, 0, -1],
    back: [0, 0, 1],
    left: [-1, 0, 0],
    right: [1, 0, 0],
  };
  const originPort = (): IAutoMoviePartLeaf.IPort => ({
    frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
    accepts: "both",
  });
  const floorLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape: floorShape },
    ports: {
      origin: originPort(),
      floor: {
        frame: { type: "facing", xyz: insidePoint, out: openOut, along: openAlong },
        accepts: "support",
      },
    },
    sites: { rest: restSite, inside: insideSite },
    ...(input.drawing?.floor === undefined ? {} : { drawing: input.drawing.floor }),
  });
  const wallPorts: Record<string, IAutoMoviePartLeaf.IPort> = {
    origin: originPort(),
  };
  for (const name of ["bottom", "top", "front", "back", "left", "right"] as const) {
    const frame = frames[name];
    wallPorts[name] = {
      frame: { type: "facing", xyz: frame.xyz, out: frame.out, along: frame.along },
      accepts: "support",
    };
  }
  const chosen: AutoMovieArchetypeCase.Face = input.by === undefined ? "bottom" : input.by;
  wallPorts.base = {
    frame: {
      type: "facing",
      xyz: frames[chosen].xyz,
      out: baseOut[chosen],
      along: frames[chosen].along,
    },
    accepts: "both",
  };
  const wallLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape: wallShape },
    ports: wallPorts,
    sites: { mouth: mouthSite },
    ...(input.drawing?.wall === undefined ? {} : { drawing: input.drawing.wall }),
  });
  return AutoMovieArchetypePart.assemble({
    base: "wall",
    uses: { floor: AutoMovieArchetypePart.use(floorLeaf), wall: AutoMovieArchetypePart.use(wallLeaf) },
    joins: {
      floorMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("wall", "origin"), AutoMovieArchetypePart.ref("floor", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("wall", "base"),
      bottom: AutoMovieArchetypePart.ref("wall", "bottom"),
      top: AutoMovieArchetypePart.ref("wall", "top"),
      front: AutoMovieArchetypePart.ref("wall", "front"),
      back: AutoMovieArchetypePart.ref("wall", "back"),
      left: AutoMovieArchetypePart.ref("wall", "left"),
      right: AutoMovieArchetypePart.ref("wall", "right"),
      floor: AutoMovieArchetypePart.ref("floor", "floor"),
    },
    sites: {
      rest: AutoMovieArchetypePart.ref("floor", "rest"),
      inside: AutoMovieArchetypePart.ref("floor", "inside"),
      mouth: AutoMovieArchetypePart.ref("wall", "mouth"),
    },
  });
}
