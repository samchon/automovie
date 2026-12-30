import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCargoPod } from "../../models/props/container/AutoMovieArchetypeCargoPod";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { CARGO_POD_BUILD } from "./CARGO_POD_BUILD";
import { CARGO_POD_COLORS } from "./CARGO_POD_COLORS";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { declareScenicStack } from "./declareScenicStack";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";

type Affordance = AutoMovieArchetypeCargoPod.Affordance;
type Dimension = AutoMovieArchetypeCargoPod.Dimension;

/** Where a corner of the eight-sided shell halfway between its axes lies. */
const CORNER = scaled<never>(0.5, Math.SQRT1_2);

/**
 * A faceted fictional pod: a hollow shell whose front quarter is a hatch hinged
 * at the right, a flat cap and a socket under its base.
 */
export function createCargoPodArchetype(
  params: AutoMovieArchetypeCargoPod.IParams,
  seed: number | undefined,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const build = { ...CARGO_POD_BUILD, ...params.build };
  const colors = { ...CARGO_POD_COLORS, ...params.colors };
  const { handle } = build;
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const height = quantity<Dimension>("height");
  const shell = difference<never>(difference<never>(1, build.base), build.cap);
  const inner = difference<never>(1, build.wall);
  const stack = declareScenicStack(width, depth, height, 8, [
    {
      id: "base",
      color: colors.base,
      height: build.base,
      lower: build.baseWidth,
      upper: 1,
      inner,
      plate: { at: "foot", share: build.floor },
    },
    {
      id: "shell",
      color: colors.shell,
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
      color: colors.cap,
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
    right: scaled<Dimension>(handle.closest, depth),
  } as const;
  const middle = sum<never>(build.base, scaled<never>(0.5, shell));
  const length = scaled<never>(handle.length, shell);
  const anchor = (part: string, at: IAutoMovieModelDeclaration.IBind<number, never>) => ({
    parent: {
      part: "hatch",
      cast: {
        from: {
          part: null,
          offset: {
            x: scaled<Dimension>(scaled<never>(CORNER, difference<never>(1, handle.inset)), width),
            y: scaled<Dimension>(sum<never>(middle, scaled<never>(at, length)), height),
          },
        },
        toward: { x: 0, y: 0, z: 1 },
        stop: "exit",
      },
      // The posts extend straight forward, independent of the hatch facet's normal.
      axes: "model",
      reach: { z: standoff },
    },
    child: { part, align: { z: "max" } },
  } as const);
  const sunk = scaled<Dimension>(scaled<never>(0.25, build.wall), depth);
  const posts = [
    { id: "hatch-post-lower", at: scaled<never>(-0.5, handle.posts) },
    { id: "hatch-post-upper", at: scaled<never>(0.5, handle.posts) },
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
          colors.base,
        ),
      ),
      boxPart<Dimension>(
        "hatch-grip",
        handle.thickness,
        scaled(length, height),
        handle.thickness,
        colors.base,
      ),
    ],
    connections: [
      ...stack.connections,
      ...posts.map(({ id, at }) => anchor(id, at)),
      anchor("hatch-grip", 0),
    ],
    relations: [
      {
        type: "apart",
        things: ["hatch", "hatch-grip"],
        from: ["shell", "base-wall", "cap-wall"],
      },
    ],
    fits: [
      {
        parts: ["hatch-grip", "hatch-post-lower", "hatch-post-upper"],
        depth: handle.thickness,
      },
      { parts: ["hatch", "hatch-post-lower", "hatch-post-upper"], depth: sunk },
    ],
    joints: [
      {
        id: "hatch",
        kind: "hinge",
        at: {
          part: null,
          offset: {
            x: scaled(scaled<never>(-1, CORNER), width),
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
        id: "grip",
        symmetry: "none",
        at: {
          part: "hatch-grip",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: handle.thickness,
        length: scaled(length, height),
      },
      { id: "mount", at: { part: null } },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
