import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBagFittings } from "./IBagFittings";

type Dimension = AutoMovieArchetypeBag.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/**
 * A zip track along the top, its pull sliding from one end to the other.
 *
 * @param build The bag's build.
 * @param aside How far the track's middle stands before the seam, so that it
 *   lies on the side of the seam that stays.
 */
export function declareBagZip(
  build: AutoMovieArchetypeBag.IBuild,
  aside: number,
): IBagFittings {
  const { radius, reach } = build.zip;
  const width = quantity<Dimension>("width");
  const end: Bind = scaled(reach / 2, width);
  const start: Bind = scaled(-reach / 2, width);
  const y: Bind = quantity<Dimension>("height");
  const z: Bind = sum<Dimension>(
    scaled<Dimension>(build.seam - 0.5, quantity("depth")),
    aside,
  );
  const lift: Bind = sum(y, 2 * radius);
  return {
    parts: [
      {
        id: "zip-track",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: start, y, z } },
          to: { part: null, offset: { x: end, y, z } },
        },
        color: build.trimColor,
      },
      {
        id: "zip-pull",
        shape: {
          type: "strut",
          radius,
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
        color: build.metalColor,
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
        travel: scaled(reach, width),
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
        aperture: 2 * radius,
        length: quantity<Dimension>("zipPullLength"),
      },
    ],
  };
}
