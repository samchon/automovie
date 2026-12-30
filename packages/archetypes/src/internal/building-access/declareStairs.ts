import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { touching } from "../contact-surfaces/touching";
import { STAIRS_COLORS } from "./STAIRS_COLORS";

/**
 * A step for each riser but the last, which rises onto the landing: a block from
 * the floor up to one riser above the last step. Each nosing is the front edge of
 * its step.
 *
 * A rail runs above the nosing line from one tread before the first nosing to
 * the last, then level past it, with a post under each end. Its gripping top
 * stands `railHeight` above the nosings: the sloped bar's axis lies its radius
 * square below that line and ends over the first and the last nosing's places,
 * so that it climbs a whole riser for every step. The level bar goes on from its
 * end.
 */
export function declareStairs(
  params: AutoMovieArchetypeStairs.IParams & Readonly<{ rail: AutoMovieArchetypeStairs.Rail }>,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStairs.Dimension>,
  build: AutoMovieArchetypeStairs.IBuild,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStairs.Affordance,
  AutoMovieArchetypeStairs.Dimension
> {
  type Node<T> = IAutoMovieModelDeclaration.INode<
    T,
    AutoMovieArchetypeStairs.Dimension
  >;
  type Length = IAutoMovieModelDeclaration.IBind<
    number,
    AutoMovieArchetypeStairs.Dimension
  >;
  const { id = "stairs", location, rail, steps: stepCount } = params;
  const steps = { dimension: "steps" } as const;
  const riser = { dimension: "riser" } as const;
  const tread = { dimension: "tread" } as const;
  const width = { dimension: "width" } as const;
  const railHeight = { dimension: "railHeight" } as const;
  const railDiameter = { dimension: "railDiameter" } as const;
  const mass = { dimension: "mass" } as const;

  const landing = { dimension: "landing" } as const;
  const radius: Length = { operator: "*", left: 0.5, right: railDiameter };
  const fall: Length = { operator: "*", left: -1, right: riser };
  const back: Length = { operator: "*", left: -1, right: tread };

  const colors = { ...STAIRS_COLORS, ...params.colors };
  const color: string = colors.steps;
  const nosing = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: -1, y: 0, z: 0 },
  } as const;
  // Step `k` is a bar from the floor up to the height `k * riser` on the middle
  // of its tread, one riser and one tread beyond the step before. The landing
  // begins at the last step's far edge, one riser higher.
  const crown = {
    part: "step",
    copy: "last",
    align: { y: "max", z: "max" },
    offset: { y: riser, z: { operator: "*", left: 0.5, right: landing } },
  } as const;
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "landing",
      color,
      shape: {
        type: "strut",
        section: { width, depth: landing },
        from: {
          part: null,
          cast: {
            from: crown,
            toward: { x: 0, y: -1, z: 0 },
            stop: {
              plane: { part: "step", copy: "last", align: { y: "min" } },
            },
          },
        },
        to: crown,
      },
    },
    {
      id: "step",
      color,
      shape: {
        type: "strut",
        section: { width, depth: tread },
        from: {
          part: null,
          cast: {
            from: { part: null },
            toward: { x: 0, y: -1, z: 0 },
            stop: {
              plane: { part: null, copy: "base", offset: { y: fall } },
            },
          },
        },
        to: { part: null },
      },
    },
  ];
  const repeats: Node<IAutoMovieModelRepeat>[] = [
    {
      parts: ["step"],
      first: 1,
      count: { operator: "-", left: steps, right: 1 },
      at: {
        part: null,
        offset: {
          y: riser,
          z: { operator: "*", left: 0.5, right: tread },
        },
      },
      course: { type: "offset", offset: { y: riser, z: tread } },
      sites: touching([
        {
          id: "step",
          at: { part: "step", align: { y: "max", z: "min" }, facing: nosing },
          length: width,
        },
      ]),
    },
  ];
  const sites: Node<IAutoMovieModelSite<AutoMovieArchetypeStairs.Affordance>>[] = [
    {
      id: `step${stepCount}`,
      at: { part: "landing", align: { y: "max", z: "min" }, facing: nosing },
      length: width,
    },
    {
      id: "landing",
      at: { part: "landing", align: { y: "max" } },
      width,
      depth: landing,
    },
  ];

  for (const { side, sign, edge } of [
    { side: "left", sign: 1, edge: "max" },
    { side: "right", sign: -1, edge: "min" },
  ] as const) {
    if (rail !== "both" && rail !== side) continue;
    const x: Length = {
      operator: "-",
      left: { operator: "*", left: -sign, right: build.clearance },
      right: { operator: "*", left: sign, right: radius },
    };
    const foot = {
      part: "step-1",
      align: { x: edge, y: "min", z: "min" },
    } as const;
    const head = {
      part: "landing",
      align: { x: edge, y: "max", z: "min" },
    } as const;
    // Up the slope, with `+Y` square out of it.
    const facing = {
      out: { x: 0, y: tread, z: fall },
      along: { x: 0, y: riser, z: tread },
    } as const;
    const sloped = {
      ...foot,
      axes: "model",
      offset: { x, y: railHeight, z: back },
      facing,
      reach: { y: { operator: "*", left: -1, right: radius } },
    } as const;
    /** Where the sloped axis passes the upright plane through a place. */
    const over = (
      plane: IAutoMovieModelDeclaration.IBind<
        IAutoMovieModelAnchor,
        AutoMovieArchetypeStairs.Dimension
      >,
    ) => ({
      part: null,
      cast: {
        from: sloped,
        toward: facing.along,
        stop: {
          plane: {
            ...plane,
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
          },
          behind: true as const,
        },
      },
      axes: "model" as const,
    });
    const low = over({ ...foot, offset: { z: back } });
    const high = over(head);
    const end = { ...high, offset: { z: build.extension } };
    for (const [name, from, to] of [
      ["rail", low, high],
      ["rail-top", high, end],
      ["post-low", { ...foot, offset: { x, z: back } }, low],
      ["post-high", { ...head, offset: { x, z: build.extension } }, end],
    ] as const)
      parts.push({
        id: `${name}-${side}`,
        color: colors.rail,
        shape: { type: "strut", radius, from, to },
      });
    sites.push({
      id: `${side}Rail`,
      symmetry: "round",
      at: {
        part: `rail-${side}`,
        axes: "model",
        facing,
      },
      aperture: railDiameter,
      length: { between: [low, high] },
    });
    // The glide line of a hand along the sloped bar, foot to head.
    sites.push({
      id: `${side}Handrail`,
      symmetry: "round",
      at: { ...low, facing },
      to: high,
      aperture: railDiameter,
    });
  }
  return {
    type: "model",
    ...(rail === "both" ? { rig: { symmetries: sidesAlike([["leftRail", "rightRail"], ["leftHandrail", "rightHandrail"]]) } } : {}),
    id,
    location,
    name: "stairs",
    draw,
    parts,
    // The runs of a rail and its posts meet in their axes.
    fits: (["left", "right"] as const).filter((side) => rail === "both" || rail === side).map((
      side,
    ) => ({
      parts: ["rail", "rail-top", "post-low", "post-high"].map((bar) => `${bar}-${side}`),
      depth: radius,
    })),
    repeats,
    sites: touching(sites),
    physics: {
      mass: { operator: "*", left: mass, right: steps },
      material: "composite",
      acoustic: "wood",
    },
  };
}
