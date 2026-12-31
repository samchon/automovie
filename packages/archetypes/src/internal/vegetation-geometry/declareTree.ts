import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { sum } from "../authored-measures/sum";
import { scaled } from "../authored-measures/scaled";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { roundSection } from "../container-geometry/roundSection";
import { TREE_BREAST_HEIGHT } from "./TREE_BREAST_HEIGHT";
import { TREE_FORMS } from "./TREE_FORMS";
import { TREE_NAMES } from "./TREE_NAMES";

/**
 * A round trunk to the crown base, drawn limbs and leaves above it with an unseen
 * ball for their mass and collider and, when asked for, level branches that wind
 * up the trunk.
 *
 * The diameter gives the dry mass and the stem's share of it by the species'
 * biomass equations; moisture adds to the mass. A branch weighs as the trunk's
 * wood does per volume, and the crown takes what is left.
 */
export function declareTree(
  params: AutoMovieArchetypeTree.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeTree.Dimension>,
  count: IAutoMovieCountedGroup.ICount,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTree.Affordance, AutoMovieArchetypeTree.Dimension> {
  const { id = "tree", location, kind } = params;
  const limb = "branchHeight" in params ? params : undefined;
  const height = { dimension: "height" } as const;
  const branchDiameter = { dimension: "branchDiameter" } as const;
  const branchLength = { dimension: "branchLength" } as const;
  const wet = {
    operator: "+",
    left: 1,
    right: { dimension: "moisture" },
  } as const;
  const total = {
    operator: "*",
    left: { dimension: "dryMass" },
    right: wet,
  } as const;
  const trunk = {
    operator: "*",
    left: { dimension: "dryStem" },
    right: wet,
  } as const;
  const base = {
    operator: "*",
    left: height,
    right: { dimension: "crownBase" },
  } as const;
  const depth = { operator: "-", left: height, right: base } as const;
  const radius = {
    operator: "/",
    left: { dimension: "dbh" },
    right: 2,
  } as const;
  const branchRadius = {
    operator: "/",
    left: branchDiameter,
    right: 2,
  } as const;
  const form: AutoMovieArchetypeTree.IForm = TREE_FORMS[kind];
  const { width, ...wood }: AutoMovieArchetypeTree.IWood = {
    ...form.wood,
    ...params.form?.wood,
  };
  const leaf: AutoMovieArchetypeTree.ILeaf = {
    ...form.leaf,
    ...params.form?.leaf,
  };
  const colors = { ...form.colors, ...params.form?.colors, ...params.colors };
  const { bark } = colors;
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeTree.Affordance, AutoMovieArchetypeTree.Dimension> = {
    type: "model",
    location,
    id,
    name: params.species?.name ?? TREE_NAMES[kind],
    draw,
    parts: [
      {
        id: "trunk",
        roughness: 0.8,
        color: bark,
        mass: trunk,
        shape: { type: "cylinder", radius, height: base },
      },
      {
        id: "crown",
        roughness: 0.8,
        color: colors.leaf,
        // The drawn limbs and leaves stand in its place; the ball keeps the
        // crown's mass and collider and draws nothing.
        opacity: 0,
        shape: {
          type: "sphere",
          radius: { operator: "/", left: depth, right: 2 },
        },
      },
      {
        id: "wood",
        roughness: 0.8,
        color: bark,
        drawn: true,
        shape: {
          type: "pattern",
          rule: {
            type: "growth",
            ...wood,
            fit: {
              height: depth,
              radius,
              ...(width === undefined ? {} : { width: scaled(width, depth) }),
            },
          },
        },
      },
      {
        id: "leaves",
        roughness: 0.8,
        drawn: true,
        color: colors.leaf,
        shape: {
          type: "pattern",
          element: {
            type: "blade",
            length: leaf.length,
            widths: [
              { at: 0, width: 0 },
              { at: leaf.widest, width: leaf.width },
              { at: 1, width: 0 },
            ],
            bend: 0,
            rows: 2,
          },
          rule: {
            type: "scatter",
            seed: leaf.seed,
            place: {
              type: "twigs",
              part: "wood",
              count: leaf.count,
              start: leaf.start,
              pitch: leaf.pitch,
              scaled: leaf.scaled,
            },
            vary: { size: leaf.vary },
          },
        },
      },
    ],
    // A bare trunk has no branch template, seat, climbing surface or branch fit.
    groups: limb === undefined ? [] : [
      {
        count,
        index: "bough",
        atFirst: {
          parts: [
            {
              id: "branch",
              roughness: 0.8,
              color: bark,
              density: { as: "trunk" },
              shape: {
                type: "strut",
                radius: branchRadius,
                from: { part: null },
                to: {
                  part: null,
                  reach: {
                    z: { operator: "+", left: radius, right: branchLength },
                  },
                },
              },
            },
          ],
          fitParts: { 0: ["branch"] },
          repeats: [
            {
              parts: ["branch"],
              separator: "",
              at: { part: null, offset: { y: { dimension: "branchHeight" } } },
              course: {
                type: "helix",
                angle: limb.divergence,
                rise: { dimension: "branchGap" },
              },
              count: limb.branches,
              sites: [
                {
                  id: "branch",
                  symmetry: "round",
                  materialPart: "branch",
                  at: {
                    part: null,
                    turn: { y: -90 },
                    reach: {
                      x: { operator: "+", left: radius, right: { operator: "/", left: branchLength, right: 2 } },
                    },
                  },
                  length: branchLength,
                  radius: branchRadius,
                  bears: { rupture: limb.rupture, root: { part: null, reach: { z: radius } } },
                },
                sitting({
                  id: "seat",
                  materialPart: "branch",
                  at: {
                    part: null,
                    reach: {
                      y: branchRadius,
                      z: { operator: "+", left: radius, right: limb.seatOut },
                    },
                  },
                  width: branchDiameter,
                  depth: limb.seatOut,
                  bears: { rupture: limb.rupture, root: { part: null, reach: { z: radius } } },
                }),
              ],
            },
          ],
          sites: touching([
            {
              id: "bole",
              symmetry: "round",
              at: {
                part: "trunk",
                facing: {
                  out: { x: 0, y: 0, z: 1 },
                  along: { x: 0, y: 1, z: 0 },
                },
              },
              length: base,
              radius,
            },
          ]),
        },
      },
    ],
    fits: [{ parts: ["trunk", "wood", "leaves"], depth: radius }],
    connections: [
      { parent: { part: null }, child: { part: "trunk", align: { y: "min" } } },
      {
        parent: { part: "trunk", align: { y: "max" } },
        child: { part: "crown", align: { y: "min" } },
      },
      {
        parent: { part: "trunk", align: { y: "max" } },
        child: { part: "wood" },
      },
    ],
    sites: touching([
      {
        id: "trunk",
        at: {
          part: "trunk",
          align: { y: "min", z: "max" },
          offset: { y: TREE_BREAST_HEIGHT },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: {
      mass: total,
      material: "wood",
    },
  };
  if (params.detail !== "high") return model;
  type Position = IAutoMovieModelDeclaration.IExpression<AutoMovieArchetypeTree.Dimension>;
  const half = scaled(0.5, base);
  const foot = scaled(-1, half);
  const bole = [roundSection(foot, radius), roundSection(half, radius)];
  // The buttress ends in a semicircle tangent to its two straight sides.
  const nose = scaled(0.22, radius);
  const buttress = (station: Position, reach: Position) => AutoMovieArchetypeSketch.section(station, [
    { point: [scaled(0.5, radius), scaled(-1, nose)], corner: true },
    {
      center: { x: difference({ operator: "*", left: reach, right: radius }, nose), y: 0 },
      radii: { x: nose, y: nose },
      from: -90,
      to: 90,
      segments: 6,
      start: { corner: true },
      end: { corner: true },
    },
    { point: [scaled(0.5, radius), nose], corner: true },
  ]);
  const rise: Position = { operator: "min", left: radius, right: half };
  const spread = params.form?.root?.spread ?? form.root?.spread ?? 1;
  const root = AutoMovieArchetypeSketch.loft([
    buttress(foot, spread),
    buttress(difference(scaled(0.5, rise), half), sum(1, scaled(quotient<never>(1, 6), difference(spread, 1)))),
    buttress(difference(rise, half), 1),
  ]);
  const flared = { operator: ">", left: spread, right: 1 } as const;
  const stem = { form: AutoMovieArchetypeSketch.loft(bole) };
  return AutoMovieArchetypeDetail.apply(model, {
    detail: params.detail,
    drawings: [
      {
        part: "trunk",
        enabled: difference<never>(1, flared),
        form: AutoMovieArchetypeSketch.group([stem]),
      },
      {
        part: "trunk",
        enabled: flared,
        form: AutoMovieArchetypeSketch.group([
          stem,
          ...[45, 135, 225, 315].map((y) => ({ form: root, turn: { y } })),
        ]),
      },
    ],
  });
}
