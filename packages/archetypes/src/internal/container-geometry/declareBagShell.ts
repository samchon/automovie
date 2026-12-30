import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { sum } from "../authored-measures/sum";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import type { IBagMade } from "./IBagMade";
import type { IBagShell } from "./IBagShell";

type Dimension = AutoMovieArchetypeBag.Dimension;
type Quantity = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const dim = quantity<Dimension>;

/**
 * A closed bag's hollow body and the lid it opens by; an open bag has none.
 *
 * A front lid is a tray hinged along the right (`-X`) edge of the seam. A top
 * lid lies between the walls, hinged along the back, and carries the handle and
 * the strap that stand on it. Only a zip holds it shut while the bag hangs from that handle.
 */
export function declareBagShell(
  form: AutoMovieArchetypeBag.IForm,
  build: IBagMade,
): IBagShell | undefined {
  const color: string = build.colors.cover;
  switch (form.opening) {
    case "open":
      return undefined;
    case "front":
      return declareFrontOpening(form.telescope, build, color);
    case "top":
      return declareTopOpening(form.shoulderStrap, build, color);
  }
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
  telescope: boolean,
  build: IBagMade,
  color: string,
): IBagShell {
  const { wall, seam, pull } = build;
  const width: Quantity = difference(dim("width"), scaled<never>(2, wall));
  const height: Quantity = difference(dim("height"), scaled<never>(2, wall));
  const middle: Quantity = scaled(0.5, dim("height"));
  const back: Quantity = scaled(-0.5, dim("depth"));
  const front: Quantity = scaled(0.5, dim("depth"));
  const at: Quantity = scaled(difference<never>(seam, 0.5), dim("depth"));
  const tub: Quantity = scaled(seam, dim("depth"));
  const tray: Quantity = scaled(difference<never>(1, seam), dim("depth"));
  // The load stands before the posts of a pull bar.
  const behind: Quantity =
    telescope ? sum<never>(pull.inset, scaled<never>(1.5, pull.post)) : wall;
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
      placeAt<Dimension>(
        "body",
        { y: middle, z: back },
        { y: "min" },
        { x: 90 },
      ),
      placeAt<Dimension>("back", { y: middle, z: back }, { z: "min" }),
      placeAt<Dimension>("lid", { y: middle, z: at }, { y: "min" }, { x: 90 }),
      placeAt<Dimension>("lid-panel", { y: middle, z: front }, { z: "max" }),
    ],
    joints: [
      {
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
        symmetry: "none",
        at: {
          part: "lid-panel",
          align: { x: "max" },
          offset: { x: wall, z: difference(scaled<never>(0.5, wall), scaled(0.5, tray)) },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: tray,
        length: dim("height"),
      },
      {
        id: "inside",
        at: {
          part: "back",
          align: { y: "min", z: "min" },
          offset: {
            z: { operator: "+", left: behind, right: scaled(0.5, depth) },
          },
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
  strapped: boolean,
  build: IBagMade,
  color: string,
): IBagShell {
  const { wall, seam } = build;
  const width: Quantity = difference(dim("width"), scaled<never>(2, wall));
  const height: Quantity = difference(dim("height"), scaled<never>(2, wall));
  const depth: Quantity = difference(dim("depth"), scaled<never>(2, wall));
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
        difference(scaled(difference<never>(1, seam), dim("depth")), wall),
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
        id: "lid",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: dim("height"), z: hinge },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["lid", "handle", ...(strapped ? ["strap"] : [])],
        rides: null,
        travel: build.opening,
      },
    ],
    sites: [
      {
        id: "inside",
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
