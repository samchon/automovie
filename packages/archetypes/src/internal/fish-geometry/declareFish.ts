import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { FISH_BANDS } from "./FISH_BANDS";
import { FISH_BUILD } from "./FISH_BUILD";
import { FISH_COLORS } from "./FISH_COLORS";
import { FISH_UNITS } from "./FISH_UNITS";
import { TROUT_MASS } from "./TROUT_MASS";

/**
 * A straight fish: a chain of links between its sections, each on a
 * hinge at its joint with the link ahead, with the fins on the links under them.
 * Each pectoral fin beats about its root as a stiff blade. A dorsal fin that is
 * stated off the hinged links stands on the nearest one, and the draw reports it.
 */
export function declareFish(
  params: AutoMovieArchetypeFish.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeFish.Affordance, Dimension> {
  const build = { ...FISH_BUILD, ...params.build };
  const colors = { ...FISH_COLORS, ...params.colors };
  const links: number = params.sections.length - 1;
  const dorsal: number = Math.max(1, Math.min(build.dorsal, links - 1));
  const length = { dimension: "length" } as const;
  const step = {
    operator: "/",
    left: { dimension: "peduncle" },
    right: links,
  } as const;
  const depths = params.sections.map(({ depth }): number => depth / 2);
  const widths = params.sections.map(({ width }): number => width / 2);
  // The deepest section touches the floor.
  const axis: number = Math.max(...depths);
  const thickness = params.finThickness;
  const parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[] = [];
  const connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>[] = [];
  const joints: IAutoMovieModelJoint<AutoMovieArchetypeFish.Affordance>[] = [];
  for (let i: number = 0; i < links; i++) {
    parts.push({
      id: `segment-${i}`,
      color: i === 0 ? colors.head : colors.flanks,
      shape: {
        type: "loft",
        outer: [
          { y: 0, radius: { x: widths[i]!, z: depths[i]! }, segments: build.sides },
          {
            y: step,
            radius: { x: widths[i + 1]!, z: depths[i + 1]! },
            segments: build.sides,
          },
        ],
      },
    });
    if (i === 0) {
      connections.push({
        // A link's own `+Y` runs aft and its `+Z` up.
        parent: { part: null, offset: { y: axis }, turn: { x: -90 } },
        child: { part: "segment-0" },
      });
      continue;
    }
    const ahead = { part: `segment-${i - 1}`, align: { y: "max" } } as const;
    connections.push({ parent: ahead, child: { part: `segment-${i}` } });
    // The flat end faces separate on the outside of a turn. Draw the skin
    // around the pivot, leaving mass and contact on the two original links.
    // Limit the round section along local +Y to one link so that short
    // links never push the skin past the snout or peduncle at rest.
    const width = widths[i]!;
    const skin = `flank-${i}`;
    parts.push({
      id: skin,
      drawn: true,
      color: colors.flanks,
      shape: {
        type: "ellipsoid",
        radii: {
          x: width,
          y: { operator: "min", left: width, right: step },
          z: depths[i]!,
        },
      },
    });
    connections.push({ parent: ahead, child: { part: skin } });
    joints.push({
      id: `segment${i}`,
      kind: "hinge",
      at: {
        ...ahead,
        axes: "model",
        facing: AFT,
      },
      travel: build.bend,
      reverse: build.bend,
      carries: [
        `segment-${i}`,
        ...(i + 1 < links ? [`flank-${i + 1}`] : []),
        ...(i === dorsal ? ["dorsal-fin"] : []),
        ...(i === links - 1 ? ["caudal-fin"] : []),
      ],
    });
  }

  // The median fins' outlines run back from their roots and up.
  const peduncle: number = depths[links]!;
  const tail = {
    operator: "-",
    left: length,
    right: { dimension: "peduncle" },
  } as const;
  const spread: number = params.caudalSpread / 2;
  // A tail deeper than the body has an asymmetric fan. Keep its full tip
  // height, with the lower lobe no lower than the belly at rest.
  const lower: number = Math.min(spread, axis);
  parts.push(
    {
      id: "dorsal-fin",
      color: colors.fins,
      shape: {
        type: "extrusion",
        outer: [
          { x: 0, y: depths[dorsal]! },
          { x: step, y: depths[dorsal + 1]! },
          {
            x: { operator: "*", left: build.dorsalPeak, right: step },
            y: depths[dorsal]! + params.dorsalHeight,
          },
        ],
        holes: [],
        depth: thickness,
      },
    },
    {
      id: "caudal-fin",
      color: colors.fins,
      shape: {
        type: "extrusion",
        outer: [
          { x: 0, y: -peduncle },
          { x: tail, y: -lower },
          { x: tail, y: params.caudalSpread - lower },
          { x: 0, y: peduncle },
        ],
        holes: [],
        depth: thickness,
      },
    },
  );
  connections.push(
    {
      parent: { part: `segment-${dorsal}`, axes: "model", facing: AFT },
      child: { part: "dorsal-fin" },
    },
    {
      parent: {
        part: `segment-${links - 1}`,
        align: { y: "max" },
        axes: "model",
        facing: AFT,
      },
      child: { part: "caudal-fin" },
    },
  );

  // The pectorals hinge at the gills. Rake the leading ray one blade
  // width forward at most, stopping at the snout. The hinge and width
  // determine the triangle area independently of the rake.
  const pectoral: number = params.pectoralLength;
  const rake = { operator: "min", left: pectoral, right: step } as const;
  const down: number = -build.pectoralRoot * depths[1]!;
  for (const [side, x] of SIDES) {
    const out: number = x * pectoral;
    // Find the actual side at this depth on the gill section. Its maximum
    // width lies at the equator, above the root of the fin.
    const gill = {
      part: "segment-0",
      axes: "model",
      cast: {
        from: { part: "segment-0", align: { y: "max" }, axes: "model", offset: { y: down } },
        toward: { x, y: 0, z: 0 },
        stop: "exit",
      },
    } as const;
    parts.push({
      id: `${side}-pectoral-fin`,
      color: colors.fins,
      shape: {
        type: "loft",
        outer: [0, thickness].map((y: number) => [
          { x: 0, y, z: 0 },
          { x: 0, y, z: -pectoral },
          { x: out, y, z: rake },
        ]),
      },
    });
    connections.push({
      parent: {
        ...gill,
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      child: { part: `${side}-pectoral-fin` },
    });
    joints.push({
      id: `${side}Pectoral`,
      kind: "hinge",
      at: {
        ...gill,
        // Along the root, so that a positive turn raises the fin's edge.
        facing: { out: { x: 0, y: 0, z: x }, along: { x, y: 0, z: 0 } },
      },
      travel: build.finBeat,
      reverse: build.finBeat,
      carries: [`${side}-pectoral-fin`],
    });
  }

  const bulge: number = Math.max(
    0,
    ...widths.slice(2).map((w) => w - widths[1]!),
  );
  const sizes = specimenChoice<Dimension>(params.sizes, FISH_BANDS, FISH_UNITS);
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeFish.Affordance, Dimension> = {
    type: "model",
    location: params.location,
    id: params.id ?? "fish",
    name: "fish",
    draw: {
      family: "fish",
      seed,
      units: FISH_UNITS,
      choices: {
        sizes: {
          ...sizes,
          options: {
            ...sizes.options,
            published: {
              ...sizes.options.published,
              // The relation of length and weight is the trout's own.
              laws: { mass: TROUT_MASS },
            },
          },
        },
      },
      fixed: {
        length: params.length,
        peduncle: params.peduncle,
        mass: params.mass,
      },
      limits: {
        peduncle: {
          required: true, minimum: 0, maximum: "length", open: "both",
          unit: "m", source: "The caudal fin starts between the snout and tail tip.",
        },
        mass: authoredLimit<Dimension>("kg", "The fish weighs something."),
      },
      constraints: [
        {
          terms: {},
          minimum: 1 - build.dorsal,
          maximum: links - 1 - build.dorsal,
          reason: "The dorsal fin stands on a link behind the head's.",
        },
      ],

    },
    parts: parts.map((part) => ({ roughness: 0.8, ...part })),
    connections,
    ...(bulge > 0
      ? {
          fits: SIDES.map(([side]) => ({
            parts: [
              `${side}-pectoral-fin`,
              ...Array.from({ length: links - 1 }, (_, i) => `segment-${i + 1}`),
            ],
            depth: bulge + thickness,
          })),
        }
      : {}),
    joints,
    physics: { mass: { dimension: "mass" }, material: "skin", acoustic: "soft" },
  };
  if (params.detail !== "high") return model;
  // Neighbours share the outline at their hinge. Symmetric shoulder knots
  // keep the tangents at the four measured extremes parallel to the axes.
  // Local +Z points towards the dorsal fin.
  const profiles = widths.map((x, i): Sketch.ISection<Dimension>["outline"] => {
    const z: number = depths[i]!;
    // Estimated fullness between the flanks and the dorsal and ventral ridges.
    const flank: number = 0.69 * x;
    const ridge: number = 0.73 * z;
    return [
      { point: [x, 0] }, { point: [flank, ridge] },
      { point: [0, z] }, { point: [-flank, ridge] },
      { point: [-x, 0] }, { point: [-flank, -ridge] },
      { point: [0, -z] }, { point: [flank, -ridge] },
    ];
  });
  return AutoMovieArchetypeDetail.apply(model, {
    detail: params.detail,
    drawings: profiles.slice(1).map((end, i) => ({
      part: `segment-${i}`,
      form: Sketch.loft([Sketch.section(0, profiles[i]!), Sketch.section(step, end)]),
    })),
  });
}

type Dimension = AutoMovieArchetypeFish.Dimension;

/** The two sides, left at +X. */
const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

/** Upright, with `+X` toward the tail. */
const AFT = {
  out: { x: 0, y: 1, z: 0 },
  along: { x: 0, y: 0, z: -1 },
} as const;
