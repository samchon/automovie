import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { FISH_BANDS } from "./FISH_BANDS";
import { FISH_UNITS } from "./FISH_UNITS";
import { FISH_SEGMENTS } from "./FISH_SEGMENTS";

/**
 * A straight trout: a chain of eight-sided links, each on a hinge at its joint
 * with the link ahead, with the fins on the links under them.
 */
export function declareFish(
  params: AutoMovieArchetypeFish.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFish.Affordance,
  AutoMovieArchetypeFish.Dimension
> {
  const length = { dimension: "length" } as const;
  const step = { operator: "/", left: { dimension: "peduncle" }, right: FISH_SEGMENTS } as const;
  const aft = { operator: "*", left: -1, right: step } as const;
  const axis = params.depths[DORSAL] / 2;
  const depths = params.depths.map((depth: number): number => depth / 2);
  const widths = params.widths.map((width: number): number => width / 2);
  const thickness = params.finThickness;
  const parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeFish.Dimension>[] = [];
  const connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeFish.Dimension>[] = [];
  const joints: IAutoMovieModelJoint<AutoMovieArchetypeFish.Affordance>[] = [];
  for (let i: number = 0; i < FISH_SEGMENTS; i++) {
    parts.push({
      id: `segment-${i}`,
      color: i === 0 ? HEAD : FLANK,
      shape: {
        type: "loft",
        outer: [
          OCTAGON.map(([x, y]) => ({ x: x * widths[i]!, y: y * depths[i]!, z: 0 })),
          OCTAGON.map(([x, y]) => ({ x: x * widths[i + 1]!, y: y * depths[i + 1]!, z: aft })),
        ],
      },
    });
    if (i === 0) {
      connections.push({
        parent: { part: null, offset: { y: axis } },
        child: { part: "segment-0" },
      });
      continue;
    }
    const ahead = { part: `segment-${i - 1}`, align: { z: "min" } } as const;
    connections.push({ parent: ahead, child: { part: `segment-${i}` } });
    joints.push({
      id: `segment${i}`,
      kind: "hinge",
      at: {
        ...ahead,
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
      },
      travel: BEND,
      reverse: BEND,
      carries: [
        `segment-${i}`,
        ...(i === DORSAL ? ["dorsal-fin"] : []),
        ...(i === FISH_SEGMENTS - 1 ? ["caudal-fin"] : []),
      ],
    });
  }

  // The median fins' outlines run back from their roots and up.
  const peduncle: number = depths[FISH_SEGMENTS]!;
  const tail = { operator: "-", left: length, right: { dimension: "peduncle" } } as const;
  const spread: number = params.caudalSpread / 2;
  parts.push(
    {
      id: "dorsal-fin",
      color: FIN,
      shape: {
        type: "extrusion",
        outer: [
          { x: 0, y: depths[DORSAL]! },
          { x: step, y: depths[DORSAL + 1]! },
          {
            x: { operator: "*", left: 0.3, right: step },
            y: depths[DORSAL]! + params.dorsalHeight,
          },
        ],
        holes: [],
        depth: thickness,
      },
    },
    {
      id: "caudal-fin",
      color: FIN,
      shape: {
        type: "extrusion",
        outer: [
          { x: 0, y: -peduncle },
          { x: tail, y: -spread },
          { x: tail, y: spread },
          { x: 0, y: peduncle },
        ],
        holes: [],
        depth: thickness,
      },
    },
  );
  connections.push(
    {
      parent: { part: `segment-${DORSAL}`, turn: { y: 90 } },
      child: { part: "dorsal-fin" },
    },
    {
      parent: {
        part: `segment-${FISH_SEGMENTS - 1}`,
        align: { z: "min" },
        turn: { y: 90 },
      },
      child: { part: "caudal-fin" },
    },
  );

  // The pectoral fins lie behind the gills, on the head.
  const pectoral: number = params.pectoralLength;
  const down: number = -0.5 * depths[1]!;
  for (const [side, x] of SIDES) {
    const out: number = x * pectoral;
    parts.push({
      id: `${side}-pectoral-fin`,
      color: FIN,
      shape: {
        type: "loft",
        outer: [0, thickness].map((y: number) => [
          { x: 0, y, z: 0 },
          { x: 0, y, z: -pectoral },
          { x: out, y: y + down, z: -pectoral },
        ]),
      },
    });
    connections.push({
      parent: {
        part: "segment-0",
        align: { z: "min" },
        offset: { x: x * widths[1]!, y: down },
      },
      child: { part: `${side}-pectoral-fin` },
    });
  }

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "fish",
    name: "fish",
    draw: {
      family: "fish",
      seed,
      units: FISH_UNITS,
      bands: FISH_BANDS,
      fixed: { length: params.length, peduncle: params.peduncle },
      limits: {
        peduncle: {
          required: true, minimum: 0, maximum: "length", open: "both",
          unit: "m", source: "The caudal fin starts between the snout and tail tip.",
        },
      },
      laws: {
        // FishBase species 239, Bayesian length-weight estimate, Ref. 93245.
        mass: {
          source: "FishBase.OncorhynchusMykiss.totalLengthWeight",
          inputs: [{ variable: "totalLength", dimension: "length" }],
        },
      },
    },
    parts,
    connections,
    joints,
    entity: { effectors: [] },
    physics: { mass: { dimension: "mass" }, material: "skin", acoustic: "soft" },
  };
}

/** The two sides, left at +X. */
const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

/** The corners of a link's eight-sided section, of its half-width and half-depth. */
const OCTAGON = [
  [1, 0, 0],
  [Math.SQRT1_2, Math.SQRT1_2, 0],
  [0, 1, 0],
  [-Math.SQRT1_2, Math.SQRT1_2, 0],
  [-1, 0, 0],
  [-Math.SQRT1_2, -Math.SQRT1_2, 0],
  [0, -1, 0],
  [Math.SQRT1_2, -Math.SQRT1_2, 0],
] as const;

/** The dorsal fin starts at the third authored section. */
const DORSAL: number = 2;

/**
 * Degrees each hinge bends either way; the five hinges bent this far curl the
 * body past a half turn, as a startled fish's C-start does.
 */
const BEND: number = 45;

/** Colours: a rainbow trout's olive head and back, silver flank and fins. */
const HEAD: string = "#6f7a52";

/** See `HEAD`. */
const FLANK: string = "#a7a98f";

/** See `HEAD`. */
const FIN: string = "#8b7f6a";
