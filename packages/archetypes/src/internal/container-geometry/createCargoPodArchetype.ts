import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCargoPod } from "../../models/props/container/AutoMovieArchetypeCargoPod";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { CARGO_POD_BUILD } from "./CARGO_POD_BUILD";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { declareScenicStack } from "./declareScenicStack";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";

type Affordance = AutoMovieArchetypeCargoPod.Affordance;
type Dimension = AutoMovieArchetypeCargoPod.Dimension;

/** Where a corner of the eight-sided shell halfway between its axes lies. */
const CORNER: number = Math.SQRT1_2 / 2;

/** How far along the hatch's outer facet, from its free edge, its grip stands. */
const GRIP: number = 0.1;

/**
 * A faceted fictional pod: a hollow shell whose front quarter is a hatch hinged
 * at the right, a flat cap and a socket under its base. A `saved` pod has no
 * such socket.
 */
export function createCargoPodArchetype(
  params: AutoMovieArchetypeCargoPod.IParams,
  seed: number | undefined,
  saved: true,
): IAutoMovieModelDeclaration<Exclude<Affordance, "mount">, Dimension>;
export function createCargoPodArchetype(
  params: AutoMovieArchetypeCargoPod.IParams,
  seed: number | undefined,
  saved: false,
): IAutoMovieModelDeclaration<Affordance, Dimension>;
export function createCargoPodArchetype(
  params: AutoMovieArchetypeCargoPod.IParams,
  seed: number | undefined,
  saved: boolean,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const build = { ...CARGO_POD_BUILD, ...params.build };
  const { handle } = build;
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const height = quantity<Dimension>("height");
  const shell = 1 - build.base - build.cap;
  const inner = 1 - build.wall;
  const stack = declareScenicStack(width, depth, height, 8, [
    {
      id: "base",
      color: build.baseColor,
      height: build.base,
      lower: build.baseWidth,
      upper: 1,
      inner,
      plate: { at: "foot", share: build.floor },
    },
    {
      id: "shell",
      color: build.shellColor,
      height: shell,
      lower: 1,
      upper: 1,
      inner,
      panels: [
        { id: "shell", from: -225, to: 45 },
        { id: "hatch", from: 45, to: 135 },
      ],
    },
    {
      id: "cap",
      color: build.capColor,
      height: build.cap,
      lower: 1,
      upper: build.capWidth,
      inner,
      plate: { at: "head", share: build.roof },
    },
  ]);
  // The grip stands no farther ahead than the ridge in the hatch's middle.
  const standoff = {
    operator: "min",
    left: handle.standoff,
    right: scaled<Dimension>(0.13, depth),
  } as const;
  const middle = build.base + shell / 2;
  const length = handle.length * shell;
  const facet = {
    x: scaled<Dimension>(CORNER * (1 - GRIP), width),
    z: scaled<Dimension>(CORNER + (0.5 - CORNER) * GRIP, depth),
  };
  const sunk = scaled<Dimension>(build.wall / 4, depth);
  const posts = [
    { id: "hatch-post-lower", at: -0.4 },
    { id: "hatch-post-upper", at: 0.4 },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "scenicContainer",
    name: SCENIC_CONTAINER_NAMES.cargoPod,
    draw: drawScenicContainer("cargoPod", params, seed),
    parts: [
      ...stack.parts,
      ...posts.map(({ id }) =>
        boxPart<Dimension>(
          id,
          handle.thickness,
          handle.thickness,
          sum(standoff, sunk),
          build.baseColor,
        ),
      ),
      boxPart<Dimension>(
        "hatch-grip",
        handle.thickness,
        scaled(length, height),
        handle.thickness,
        build.baseColor,
      ),
    ],
    connections: [
      ...stack.connections,
      ...posts.map(({ id, at }) =>
        placeAt<Dimension>(
          id,
          {
            x: facet.x,
            y: scaled(middle + at * length, height),
            z: sum(facet.z, standoff),
          },
          { z: "max" },
        ),
      ),
      placeAt<Dimension>(
        "hatch-grip",
        {
          x: facet.x,
          y: scaled(middle, height),
          z: sum(facet.z, standoff),
        },
        { z: "max" },
      ),
    ],
    relations: [
      {
        type: "apart",
        things: ["hatch", "hatch-grip"],
        from: ["shell", "base-wall", "cap-wall"],
      },
    ],
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: {
          part: null,
          offset: {
            x: scaled(-CORNER, width),
            y: scaled(middle, height),
            z: scaled(CORNER, depth),
          },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        carries: ["hatch", "hatch-grip", ...posts.map(({ id }) => id)],
        rides: null,
        travel: build.opening,
      },
    ],
    sites: touching([
      declareScenicSupport("top", "cap"),
      declareScenicSupport("inside", "base", ["base-wall"]),
      {
        id: "hatch",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "hatch-grip",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: handle.thickness,
        length: scaled(length, height),
      },
      ...(saved
        ? []
        : ([
            {
              id: "mount",
              kind: "socket",
              direction: "along",
              at: { part: null },
            },
          ] as const)),
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
