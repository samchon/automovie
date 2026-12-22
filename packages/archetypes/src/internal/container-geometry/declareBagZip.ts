import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBagFittings } from "./IBagFittings";

type Dimension = AutoMovieArchetypeBag.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Radius of the zip's track and of its pull, metres (provisional). */
const RADIUS: number = 0.003;

/** A zip track along the top, its pull sliding from one end to the other. */
export function declareBagZip(): IBagFittings {
  const width = quantity<Dimension>("width");
  const end: Bind = scaled(0.4, width);
  const start: Bind = scaled(-0.4, width);
  const y: Bind = quantity<Dimension>("height");
  const z: Bind = scaled<Dimension>(0.3, quantity("depth"));
  const lift: Bind = sum(y, 2 * RADIUS);
  return {
    parts: [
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
          from: { part: null, offset: { x: start, y: lift, z } },
          to: {
            part: null,
            offset: {
              x: start,
              y: lift,
              z: sum<Dimension>(z, quantity("zipPullLength")),
            },
          },
        },
        color: "#8a8d91",
      },
    ],
    connections: [],
    joints: [
      {
        id: "zipSlide",
        kind: "slider",
        at: {
          part: null,
          offset: { x: start, y: lift, z },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: scaled(0.8, width),
        carries: ["zip-pull"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "zipTrack",
        kind: "bar",
        symmetry: "none",
        at: { part: null, offset: { x: start, y, z } },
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
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: 2 * RADIUS,
        length: quantity<Dimension>("zipPullLength"),
      },
    ],
  };
}
