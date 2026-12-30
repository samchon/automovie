import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBagFittings } from "./IBagFittings";
import type { IBagMade } from "./IBagMade";

/**
 * An open tote's zipped pocket: a panel on the front wall, the zip's track along
 * the panel's upper edge and its pull hanging down in front of the panel.
 */
export function declareTotePocket(
  build: IBagMade,
): IBagFittings {
  const { pocket } = build;
  const { radius } = build.zip;
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const pull = quantity<Dimension>("zipPullLength");
  const end: Bind = scaled(scaled<never>(0.5, pocket.width), width);
  const start: Bind = scaled(scaled<never>(0.5, scaled<never>(-1, pocket.width)), width);
  const wall = scaled<Dimension>(0.5, quantity("depth"));
  const y = sum<Dimension>(scaled(pocket.top, height), radius);
  const z = sum<Dimension>(wall, radius);
  const front = sum<Dimension>(wall, scaled<never>(3, radius));
  return {
    parts: [
      {
        id: "zip-pocket",
        shape: {
          type: "box",
          width: scaled(pocket.width, width),
          height: scaled(pocket.height, height),
          depth: scaled<never>(2, radius),
        },
        color: build.colors.pocket,
      },
      {
        id: "zip-track",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: start, y, z } },
          to: { part: null, offset: { x: end, y, z } },
        },
        color: build.colors.trim,
      },
      {
        id: "zip-pull",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: start, y, z: front } },
          to: {
            part: null,
            offset: { x: start, y: difference(y, pull), z: front },
          },
        },
        color: build.colors.metal,
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: scaled(pocket.top, height), z: wall },
        },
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
        travel: scaled(pocket.width, width),
        carries: ["zip-pull"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "zipTrack",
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
        symmetry: "none",
        at: {
          part: "zip-pull",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
        },
        aperture: scaled<never>(2, radius),
        length: pull,
      },
    ],
  };
}
type Dimension = AutoMovieArchetypeBag.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
