import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { profiledAnimal } from "../animal-detail/profiledAnimal";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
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
  const links = params.sections.slice(1);
  const count = {
    name: "sections", value: params.sections.length, least: SECTION_COUNT.minimum, reason: SECTION_COUNT.source,
  };
  // Each hinged link offers a dorsal mount. The compiler selects the one
  // nearest the stated station and reports an invalid station on the draw.
  const dorsal = { dimension: "dorsal" } as const;
  const length = { dimension: "length" } as const;
  const step = {
    operator: "/",
    left: { dimension: "peduncle" },
    right: links.length,
  } as const;
  const depths = params.sections.map(({ depth }) => scaled<Dimension>(0.5, depth));
  const widths = params.sections.map(({ width }) => scaled<Dimension>(0.5, width));
  // The deepest section touches the floor.
  const axis = depths.reduce<IAutoMovieModelDeclaration.IExpression<Dimension>>((a, b) => larger<Dimension>(a, b), 0);
  const thickness = params.finThickness;
  const parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[] = [];
  const connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>[] = [];
  const joints: IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<AutoMovieArchetypeFish.Affordance>, Dimension>[] = [];
  for (const i of links.keys()) {
    parts.push({
      id: `segment-${i}`,
      color: i === 0 ? colors.head : colors.flanks,
      // The flanks' skin is what shows of the links behind the head.
      ...(i === 0 ? {} : { opacity: 0 }),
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
    const here = scaled<Dimension>(
      i === 1 ? 1 : { operator: ">", left: dorsal, right: difference(i, 0.5) },
      i === links.length - 1 ? 1 : difference(1, { operator: ">", left: dorsal, right: sum(i, 0.5) }),
    );
    parts.push({
      enabled: here,
      id: "dorsal-fin",
      color: colors.fins,
      shape: {
        type: "extrusion",
        outer: [
          { x: 0, y: depths[i]! },
          { x: step, y: depths[i + 1]! },
          {
            x: { operator: "*", left: build.dorsalPeak, right: step },
            y: sum(depths[i]!, params.dorsalHeight),
          },
        ],
        holes: [],
        depth: thickness,
      },
    });
    connections.push({
      enabled: here,
      parent: { part: `segment-${i}`, axes: "model", facing: AFT },
      child: { part: "dorsal-fin" },
    });
    const hinge = {
      id: `segment${i}`,
      kind: "hinge",
      at: {
        ...ahead,
        axes: "model",
        facing: AFT,
      },
      travel: build.bend,
      reverse: build.bend,
    } as const;
    const carries = [`segment-${i}`, ...(i === links.length - 1 ? ["caudal-fin"] : [])];
    joints.push(
      { ...hinge, enabled: here, carries: [...carries, "dorsal-fin"] },
      { ...hinge, enabled: difference(1, here), carries },
    );
  }

  // One skin over the links behind the head. It leaves the head at its rim and
  // turns with both links by half at each hinge.
  parts.push({
    id: "flanks",
    color: colors.flanks,
    shape: {
      type: "skin",
      tubes: [
        {
          type: "sections",
          sections: [
            {
              at: { part: "segment-0", align: { y: "max" } },
              across: widths[1]!,
              along: depths[1]!,
              influences: [{ part: "segment-0", weight: 1 }],
            },
            {
              at: { part: "segment-1", align: { y: { share: COLLAR } } },
              across: sum(widths[1]!, scaled(COLLAR, difference(widths[2]!, widths[1]!))),
              along: sum(depths[1]!, scaled(COLLAR, difference(depths[2]!, depths[1]!))),
              influences: [
                { part: "segment-0", weight: 0.5 },
                { part: "segment-1", weight: 0.5 },
              ],
            },
            ...links.slice(2).map((_, i) => ({
              at: { part: `segment-${i + 2}`, align: { y: "min" } } as const,
              across: widths[i + 2]!,
              along: depths[i + 2]!,
              influences: [
                { part: `segment-${i + 1}`, weight: 0.5 },
                { part: `segment-${i + 2}`, weight: 0.5 },
              ],
            })),
            {
              at: { part: `segment-${links.length - 1}`, align: { y: "max" } },
              across: widths[links.length]!,
              along: depths[links.length]!,
              influences: [{ part: `segment-${links.length - 1}`, weight: 1 }],
            },
          ],
        },
      ],
    },
  });

  // The median fins' outlines run back from their roots and up.
  const peduncle = depths[links.length]!;
  const tail = {
    operator: "-",
    left: length,
    right: { dimension: "peduncle" },
  } as const;
  const spread = scaled<Dimension>(0.5, params.caudalSpread);
  // A tail deeper than the body has an asymmetric fan. Keep its full tip
  // height, with the lower lobe no lower than the belly at rest.
  const lower = smaller<Dimension>(spread, axis);
  parts.push(
    {
      id: "caudal-fin",
      color: colors.fins,
      shape: {
        type: "extrusion",
        outer: [
          { x: 0, y: scaled(-1, peduncle) },
          { x: tail, y: scaled(-1, lower) },
          { x: tail, y: difference(params.caudalSpread, lower) },
          { x: 0, y: peduncle },
        ],
        holes: [],
        depth: thickness,
      },
    },
  );
  connections.push(
    {
      parent: {
        part: `segment-${links.length - 1}`,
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
  const down = scaled<Dimension>(scaled(-1, build.pectoralRoot), depths[1]!);
  for (const [side, x] of SIDES) {
    const out = scaled<Dimension>(x, pectoral);
    // Find the actual side at this depth on the gill section. Its maximum
    // width lies at the equator, above the root of the fin.
    const gill = {
      part: "segment-0",
      axes: "model",
      cast: {
        from: {
          part: "segment-0",
          align: { y: "max" },
          axes: "model",
          offset: { y: down },
        },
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
          { x: 0, y, z: scaled<Dimension>(-1, pectoral) },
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

  const bulge = widths.slice(2)
    .map((width) => difference<Dimension>(width, widths[1]!))
    .reduce<IAutoMovieModelDeclaration.IExpression<Dimension>>((a, b) => larger<Dimension>(a, b), 0);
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
        dorsal: build.dorsal,
        sections: params.sections.length,
      },
      limits: {
        sections: SECTION_COUNT,
        dorsal: {
          whole: true, minimum: null, maximum: null, unit: "",
          source: "The dorsal fin starts at a numbered section.",
        },
        peduncle: {
          required: true, minimum: 0, maximum: "length", open: "both",
          unit: "m", source: "The caudal fin starts between the snout and tail tip.",
        },
        mass: authoredLimit<Dimension>("kg", "The fish weighs something."),
      },
      constraints: [
        {
          terms: { dorsal: 1 },
          minimum: 1,
          maximum: difference<never>(links.length, 1),
          requires: [count],
          reason: "The dorsal fin stands on a link behind the head's.",
        },
      ],
    },
    parts: parts.map((part) => ({ roughness: 0.8, ...part })),
    connections,
    fits: SIDES.map(([side]) => ({
      enabled: { operator: ">", left: bulge, right: 0 },
      parts: [
        `${side}-pectoral-fin`,
        ...links.slice(1).map((_, i) => `segment-${i + 1}`),
      ],
      depth: sum(bulge, thickness),
    })),
    joints,
    physics: { mass: { dimension: "mass" }, material: "skin", acoustic: "soft" },
  };
  if (params.detail !== "high") return profiledAnimal(model, count);
  // The head's local +Z points towards the dorsal fin. Symmetric shoulder knots
  // keep the tangents at the four measured extremes parallel to the axes.
  const head = HEAD_RUN.map(({ at, across, up }) => {
    const x = sum<Dimension>(widths[0]!, scaled(across, difference(widths[1]!, widths[0]!)));
    const z = sum<Dimension>(depths[0]!, scaled(up, difference(depths[1]!, depths[0]!)));
    return AutoMovieArchetypeSketch.section<Dimension>(
      scaled(at, step),
      HEAD_SECTION.map(([i, j]) => ({
        point: [scaled<Dimension>(i, x), scaled<Dimension>(j, z)] as const,
      })),
    );
  });
  // Across the tail fin, from its leading edge at the root to the fork. It is thickest in its ridge.
  const blade = (y: IAutoMovieModelDeclaration.IExpression<Dimension>, share: number): AutoMovieArchetypeSketch.ISection<Dimension> => AutoMovieArchetypeSketch.section<Dimension>(
    y,
    [
      { point: [scaled(share, tail), 0], corner: true },
      { point: [scaled(scaled(0.7, share), tail), scaled(0.4, thickness)] },
      { point: [scaled(scaled(0.4, share), tail), scaled(0.5, thickness)], corner: true },
      { point: [scaled(scaled(0.2, share), tail), scaled(0.4, thickness)] },
      { point: [0, 0], corner: true },
      { point: [scaled(scaled(0.2, share), tail), scaled(-0.4, thickness)] },
      { point: [scaled(scaled(0.4, share), tail), scaled(-0.5, thickness)], corner: true },
      { point: [scaled(scaled(0.7, share), tail), scaled(-0.4, thickness)] },
    ],
  );
  const tip = (y: IAutoMovieModelDeclaration.IExpression<Dimension>): AutoMovieArchetypeSketch.ISection<Dimension> => AutoMovieArchetypeSketch.section<Dimension>(
    y,
    [{ point: [tail, 0] }],
  );
  const upper = difference<Dimension>(params.caudalSpread, lower);
  return profiledAnimal(AutoMovieArchetypeDetail.apply(model, {
    detail: params.detail,
    drawings: [
      { part: "segment-0", form: AutoMovieArchetypeSketch.loft<Dimension>(head) },
      // A tail that does not spread beyond its root has no lobes to draw.
      {
        enabled: { operator: ">", left: smaller(lower, upper), right: peduncle },
        part: "caudal-fin",
        form: AutoMovieArchetypeSketch.loft<Dimension>([
          tip(scaled(-1, lower)), blade(scaled(-1, peduncle), 0.74),
          blade(0, 0.6), blade(peduncle, 0.74), tip(upper),
        ]),
      },
    ],
  }), count);
}

type Dimension = AutoMovieArchetypeFish.Dimension;

/** At least the snout, gill and peduncle sections are needed. */
const SECTION_COUNT = {
  minimum: 3, maximum: null, whole: true, unit: "",
  source: "The body needs a head link and at least one hinged link.",
} as const;

/**
 * Across the head, in shares of its half width and half depth, with an
 * estimated fullness between the flanks and the dorsal and ventral ridges.
 */
const HEAD_SECTION: readonly (readonly [number, number])[] = [
  [1, 0],
  [0.69, 0.73],
  [0, 1],
  [-0.69, 0.73],
  [-1, 0],
  [-0.69, -0.73],
  [0, -1],
  [0.69, -0.73],
];

/**
 * From the snout to the gill, the share of the growth in width and depth that
 * each station has reached. The cheeks fill before the brow. A design choice.
 */
const HEAD_RUN: readonly { readonly at: number; readonly across: number; readonly up: number }[] = [
  { at: 0, across: 0, up: 0 },
  { at: 0.4, across: 0.62, up: 0.5 },
  { at: 0.75, across: 0.92, up: 0.84 },
  { at: 1, across: 1, up: 1 },
];

/** Share of the second link over which the flanks' skin leaves the head. A design choice. */
const COLLAR = 0.05;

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
