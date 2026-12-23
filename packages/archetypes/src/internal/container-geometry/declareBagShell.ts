import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelShape,
} from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import type { IBagFittings } from "./IBagFittings";

type Dimension = AutoMovieArchetypeBag.Dimension;
type Quantity = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Closed = Exclude<AutoMovieArchetypeBag.Kind, "tote">;

/** A closed bag's shell and what fills it. */
export interface IBagShell extends IBagFittings {
  /** The side of the seam that stays when the lid turns, along `Z`. */
  fast: 1 | -1;

  /** The clear room inside, as a shape and where it stands. */
  room: {
    shape: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShape, Dimension>;
    place: IAutoMovieModelDeclaration.INode<
      IAutoMovieModelConnection,
      Dimension
    >;
  };
}

/** Whether a bag opens at its front, like a book, or at its top. */
const LIDS: Readonly<Record<Closed, "front" | "top">> = {
  backpack: "front",
  suitcase: "front",
  briefcase: "front",
  toolbox: "top",
  handbag: "top",
  duffel: "top",
};

const dim = quantity<Dimension>;

/**
 * A closed bag's hollow body and the lid it opens by.
 *
 * A front lid is a tray hinged along the right (`-X`) edge of the seam. A top
 * lid lies between the walls, hinged along the back, and carries the handle that
 * stands on it.
 */
export function declareBagShell(
  kind: Closed,
  build: AutoMovieArchetypeBag.IBuild,
  color: string,
): IBagShell {
  return LIDS[kind] === "front"
    ? declareFrontOpening(kind, build, color)
    : declareTopOpening(build, color);
}

/** Four walls in one ring, `reach` long from its own origin along `+Y`. */
function wallRing(
  id: string,
  across: Quantity,
  reach: Quantity,
  wall: number,
  color: string,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> {
  const ring = (y: Quantity, inset: number) => {
    const x: Quantity = difference(scaled(0.5, dim("width")), inset);
    const z: Quantity = difference(scaled(0.5, across), inset);
    return [
      { x: scaled(-1, x), y, z: scaled(-1, z) },
      { x, y, z: scaled(-1, z) },
      { x, y, z },
      { x: scaled(-1, x), y, z },
    ];
  };
  return {
    id,
    shape: {
      type: "loft",
      closed: true,
      outer: [ring(0, 0), ring(reach, 0)],
      inner: [ring(0, wall), ring(reach, wall)],
    },
    color,
  };
}

function declareFrontOpening(
  kind: Closed,
  build: AutoMovieArchetypeBag.IBuild,
  color: string,
): IBagShell {
  const { wall, seam, pull } = build;
  const width: Quantity = difference(dim("width"), 2 * wall);
  const height: Quantity = difference(dim("height"), 2 * wall);
  const middle: Quantity = scaled(0.5, dim("height"));
  const back: Quantity = scaled(-0.5, dim("depth"));
  const front: Quantity = scaled(0.5, dim("depth"));
  const at: Quantity = scaled(seam - 0.5, dim("depth"));
  const tub: Quantity = scaled(seam, dim("depth"));
  const tray: Quantity = scaled(1 - seam, dim("depth"));
  // The load of a suitcase stands before the posts of its pull bar.
  const behind: number =
    kind === "suitcase" ? pull.inset + 1.5 * pull.post : wall;
  const depth: Quantity = difference(tub, behind);
  return {
    fast: -1,
    parts: [
      wallRing("body", dim("height"), tub, wall, color),
      boxPart<Dimension>("back", width, height, wall, color),
      wallRing("lid", dim("height"), tray, wall, color),
      boxPart<Dimension>("lid-panel", width, height, wall, color),
    ],
    connections: [
      placeAt<Dimension>("body", { y: middle, z: back }, { y: "min" }, { x: 90 }),
      placeAt<Dimension>("back", { y: middle, z: back }, { z: "min" }),
      placeAt<Dimension>("lid", { y: middle, z: at }, { y: "min" }, { x: 90 }),
      placeAt<Dimension>("lid-panel", { y: middle, z: front }, { z: "max" }),
    ],
    joints: [
      {
        // @todo No joint can hold another. Once one can, a shut zip or latch
        // keeps the lid at rest; until then an author draws it first.
        id: "lid",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: scaled(-0.5, dim("width")), y: middle, z: at },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        carries: ["lid", "lid-panel"],
        rides: null,
        travel: build.opening,
      },
    ],
    sites: [
      {
        id: "lidEdge",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "lid-panel",
          align: { x: "max" },
          offset: { x: wall, z: difference(wall / 2, scaled(0.5, tray)) },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: tray,
        length: dim("height"),
      },
      {
        id: "inside",
        kind: "cavity",
        at: {
          part: "back",
          align: { y: "min", z: "min" },
          offset: { z: { operator: "+", left: behind, right: scaled(0.5, depth) } },
        },
        width,
        depth,
        height,
        gate: "lid",
        retention: "lid-closed",
      },
    ],
    room: {
      shape: { type: "box", width, height, depth },
      place: placeAt<Dimension>(
        "contents",
        { y: wall, z: { operator: "+", left: back, right: behind } },
        { y: "min", z: "min" },
      ),
    },
  };
}

function declareTopOpening(
  build: AutoMovieArchetypeBag.IBuild,
  color: string,
): IBagShell {
  const { wall, seam } = build;
  const width: Quantity = difference(dim("width"), 2 * wall);
  const height: Quantity = difference(dim("height"), 2 * wall);
  const depth: Quantity = difference(dim("depth"), 2 * wall);
  const hinge: Quantity = {
    operator: "+",
    left: scaled(-0.5, dim("depth")),
    right: wall,
  };
  return {
    fast: 1,
    parts: [
      wallRing("body", dim("depth"), dim("height"), wall, color),
      boxPart<Dimension>("bottom", width, wall, depth, color),
      boxPart<Dimension>(
        "lid",
        width,
        wall,
        difference(scaled(seam, dim("depth")), wall),
        color,
      ),
      boxPart<Dimension>(
        "top-front",
        width,
        wall,
        difference(scaled(1 - seam, dim("depth")), wall),
        color,
      ),
    ],
    connections: [
      placeAt<Dimension>("body", {}, { y: "min" }),
      placeAt<Dimension>("bottom", {}, { y: "min" }),
      placeAt<Dimension>(
        "lid",
        { y: dim("height"), z: hinge },
        { y: "max", z: "min" },
      ),
      placeAt<Dimension>(
        "top-front",
        { y: dim("height"), z: scaled(-1, hinge) },
        { y: "max", z: "max" },
      ),
    ],
    joints: [
      {
        // @todo No joint can hold another. Once one can, a shut zip or latch
        // keeps the lid at rest while the bag hangs from the handle on it.
        id: "lid",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: dim("height"), z: hinge },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["lid", "handle", "handle-riser-left", "handle-riser-right"],
        rides: null,
        travel: build.opening,
      },
    ],
    sites: [
      {
        id: "inside",
        kind: "cavity",
        at: { part: "bottom", align: { y: "max" } },
        width,
        depth,
        height,
        gate: "lid",
        retention: "lid-closed",
      },
    ],
    room: {
      shape: { type: "box", width, height, depth },
      place: placeAt<Dimension>("contents", { y: wall }, { y: "min" }),
    },
  };
}
