import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBagFittings } from "./IBagFittings";

type Dimension = AutoMovieArchetypeBag.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Radius of the zip's track and of its pull, metres (provisional). */
const RADIUS: number = 0.003;

/**
 * An open tote's zipped pocket: a panel on the front wall, the zip's track along
 * the panel's upper edge and its pull hanging down in front of the panel.
 */
export function declareTotePocket(): IBagFittings {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const pull = quantity<Dimension>("zipPullLength");
  const end: Bind = scaled(0.35, width);
  const start: Bind = scaled(-0.35, width);
  const wall = scaled<Dimension>(0.5, quantity("depth"));
  const y = sum<Dimension>(scaled(0.6, height), RADIUS);
  const z = sum<Dimension>(wall, RADIUS);
  const front = sum<Dimension>(wall, 3 * RADIUS);
  return {
    parts: [
      {
        id: "zip-pocket",
        shape: {
          type: "box",
          width: scaled(0.7, width),
          height: scaled(0.35, height),
          depth: 2 * RADIUS,
        },
        color: "#a5834f",
      },
      {
        id: "zip-track",
        shape: {
          type: "strut",
          radius: RADIUS,
          from: { part: null, offset: { x: start, y, z } },
          to: { part: null, offset: { x: end, y, z } },
        },
        color: "#22262b",
      },
      {
        id: "zip-pull",
        shape: {
          type: "strut",
          radius: RADIUS,
          from: { part: null, offset: { x: start, y, z: front } },
          to: {
            part: null,
            offset: { x: start, y: difference(y, pull), z: front },
          },
        },
        color: "#8a8d91",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: scaled(0.6, height), z: wall } },
        child: { part: "zip-pocket", align: { y: "max", z: "min" } },
      },
    ],
    joints: [
      {
        id: "zipSlide",
        kind: "slider",
        at: {
          part: null,
          offset: { x: start, y, z: front },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: scaled(0.7, width),
        carries: ["zip-pull"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "zipTrack",
        kind: "bar",
        symmetry: "none",
        at: {
          part: null,
          offset: { x: start, y, z },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        to: { part: null, offset: { x: end, y, z } },
        rides: null,
      },
      {
        id: "zipPull",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "zip-pull",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
        },
        grip: "precision",
        aperture: 2 * RADIUS,
        length: pull,
      },
    ],
  };
}
