import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import type { IStairsChoices } from "./IStairsChoices";
import { STAIRS_CLEARANCE } from "./STAIRS_CLEARANCE";
import { STAIRS_EXTENSION } from "./STAIRS_EXTENSION";
import { STAIRS_LANDING } from "./STAIRS_LANDING";

/**
 * A step for each riser but the last, which rises onto the landing. Each nosing
 * is the front edge of its step.
 *
 * A rail runs above the nosing line from one tread before the first nosing to
 * the last, then level past it, with a post under each end. Its gripping top
 * stands `railHeight` above the nosings, so its axis lies the bar's radius over
 * the slope's cosine lower.
 */
export function declareStairs(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStairs.Dimension,
    IStairsChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStairs.Affordance,
  AutoMovieArchetypeStairs.Dimension
> {
  const { riser, tread, width, railHeight, railDiameter, steps, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeStairs.Dimension, number>
    >;
  const { rail } = dimensions.choices;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
    values: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
    most?: number,
  ): number => AutoMovieCoreModelCompiler.derive({ terms, most }, values);
  const landing: number = law(
    [{ factor: 1, powers: { width: 1 } }],
    { width },
    STAIRS_LANDING,
  );
  const radius: number = law([{ factor: 0.5, powers: { railDiameter: 1 } }], {
    railDiameter,
  });
  const squares: number = law(
    [
      { factor: 1, powers: { riser: 2 } },
      { factor: 1, powers: { tread: 2 } },
    ],
    { riser, tread },
  );
  const slant: number = law([{ factor: 1, powers: { squares: 0.5 } }], {
    squares,
  });
  const axis: number = law(
    [
      { factor: 1, powers: { railHeight: 1 } },
      { factor: -1, powers: { radius: 1, slant: 1, tread: -1 } },
    ],
    { railHeight, radius, slant, tread },
  );
  const fall: number = law([{ factor: -1, powers: { riser: 1 } }], { riser });
  const back: number = law([{ factor: -1, powers: { tread: 1 } }], { tread });

  const color: string = "#b9b4a8";
  const nosing = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: -1, y: 0, z: 0 },
  } as const;
  // Step `k` is a bar from the floor up to the height `k * riser` on the middle
  // of its tread, one riser and one tread beyond the step before. The landing
  // stands at the last step's far edge.
  const parts: IAutoMovieModelElement[] = [
    {
      id: "landing",
      color,
      shape: {
        type: "box",
        width,
        height: law([{ factor: 1, powers: { steps: 1, riser: 1 } }], {
          steps,
          riser,
        }),
        depth: landing,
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
  const connections: IAutoMovieModelConnection[] = [
    {
      parent: { part: "step", copy: "last", align: { y: "min", z: "max" } },
      child: { part: "landing", align: { y: "min", z: "min" } },
    },
  ];
  const repeats: IAutoMovieModelRepeat[] = [
    {
      parts: ["step"],
      first: 1,
      count: law([{ factor: 1, powers: { steps: 1 } }, { factor: -1 }], {
        steps,
      }),
      at: {
        part: null,
        offset: {
          y: riser,
          z: law([{ factor: 0.5, powers: { tread: 1 } }], { tread }),
        },
      },
      course: { type: "offset", offset: { y: riser, z: tread } },
      sites: [
        {
          id: "step",
          kind: "ledge",
          at: { part: "step", align: { y: "max", z: "min" }, facing: nosing },
          length: width,
        },
      ],
    },
  ];
  const sites: IAutoMovieModelSite<AutoMovieArchetypeStairs.Affordance>[] = [
    {
      id: `step${steps}`,
      kind: "ledge",
      at: { part: "landing", align: { y: "max", z: "min" }, facing: nosing },
      length: width,
    },
    {
      id: "landing",
      kind: "surface",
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
    const x: number = law(
      [
        { factor: -sign * STAIRS_CLEARANCE },
        { factor: -sign, powers: { radius: 1 } },
      ],
      { radius },
    );
    const foot = {
      part: "step-1",
      align: { x: edge, y: "min", z: "min" },
    } as const;
    const head = {
      part: "landing",
      align: { x: edge, y: "max", z: "min" },
    } as const;
    const low = { ...foot, offset: { x, y: axis, z: back } };
    const high = { ...head, offset: { x, y: axis } };
    const end = { ...head, offset: { x, y: axis, z: STAIRS_EXTENSION } };
    for (const [name, from, to] of [
      ["rail", low, high],
      ["rail-top", high, end],
      ["post-low", { ...foot, offset: { x, z: back } }, low],
      ["post-high", { ...head, offset: { x, z: STAIRS_EXTENSION } }, end],
    ] as const)
      parts.push({
        id: `${name}-${side}`,
        color: "#55595f",
        shape: { type: "strut", radius, from, to },
      });
    sites.push({
      id: `${side}Rail`,
      kind: "bar",
      symmetry: "round",
      at: {
        part: `rail-${side}`,
        axes: "model",
        facing: {
          out: { x: 0, y: tread, z: fall },
          along: { x: 0, y: riser, z: tread },
        },
      },
      grip: "power",
      aperture: railDiameter,
      length: law([{ factor: 1, powers: { steps: 1, slant: 1 } }], {
        steps,
        slant,
      }),
    });
  }
  return {
    id,
    name: "stairs",
    dimensions,
    parts,
    connections,
    repeats,
    sites,
    physics: {
      mass: law([{ factor: 1, powers: { mass: 1, steps: 1 } }], {
        mass,
        steps,
      }),
      material: "composite",
      acoustic: "wood",
    },
  };
}
