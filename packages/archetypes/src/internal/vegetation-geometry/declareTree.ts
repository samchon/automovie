import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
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
  // The branches wind up the trunk, each turned the divergence from the last
  // and a gap higher, the first at the branch height.
  const limbs: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeTree.Dimension>[] =
    limb === undefined
      ? []
      : [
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
        ];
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
      ...limbs,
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
    repeats:
      limb === undefined
        ? []
        : [
            {
              parts: ["branch"],
              separator: "",
              at: { part: null, offset: { y: { dimension: "branchHeight" } } },
              course: {
                type: "helix",
                angle: limb.divergence,
                rise: { dimension: "branchGap" },
              },
              count: { dimension: "branches" },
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
    // The crown's wood grows out of the trunk, and so does each branch.
    fits: [{ parts: ["trunk", "wood", "leaves", ...limbs.map(({ id: branch }) => branch)], depth: radius }],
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
      ...(limb === undefined
        ? []
        : [
            {
              id: "bole" as const,
              symmetry: "round" as const,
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
  const section = (
    station: Position,
    outline: readonly (readonly [across: number, along: number, corner?: true])[],
  ) =>
    Sketch.section(station, outline.map(([across, along, corner]) =>
      ({ point: [scaled(across, radius), scaled(along, radius)] as const, ...(corner && { corner }) })));
  const half = scaled(0.5, base);
  const foot = scaled(-1, half);
  // The bole keeps its measured radius from the ground, including the contact at breast height.
  const bole = ([foot, half] as const).map((station) =>
    section(station, [
      [1, 0],
      [Math.SQRT1_2, Math.SQRT1_2],
      [0, 1],
      [-Math.SQRT1_2, Math.SQRT1_2],
      [-1, 0],
      [-Math.SQRT1_2, -Math.SQRT1_2],
      [0, -1],
      [Math.SQRT1_2, -Math.SQRT1_2],
    ]),
  );
  // Between its cardinal sides a buttress with a round nose runs out over the ground. It rises
  // one radius, at most halfway to the crown, and ends in the surface of the bole.
  const NOSE = 0.22;
  const [near, far] = [0.5 * NOSE, Math.sqrt(0.75) * NOSE];
  const buttress = (station: Position, reach: number) => section(station, [
    [0.5, -NOSE, true],
    [reach - NOSE, -NOSE, true],
    [reach - NOSE + near, -far],
    [reach - NOSE + far, -near],
    [reach, 0],
    [reach - NOSE + far, near],
    [reach - NOSE + near, far],
    [reach - NOSE, NOSE, true],
    [0.5, NOSE, true],
  ]);
  const rise: Position = { operator: "min", left: radius, right: half };
  const spread = params.form?.root?.spread ?? form.root?.spread ?? 1;
  const root = Sketch.loft([
    buttress(foot, spread),
    buttress(difference(scaled(0.5, rise), half), 1 + (spread - 1) / 6),
    buttress(difference(rise, half), 1),
  ]);
  return AutoMovieArchetypeDetail.apply(model, {
    detail: params.detail,
    drawings: [{
      part: "trunk",
      form: Sketch.group([
        { form: Sketch.loft(bole) },
        ...(spread > 1 ? [45, 135, 225, 315].map((y) => ({ form: root, turn: { y } })) : []),
      ]),
    }],
  });
}
