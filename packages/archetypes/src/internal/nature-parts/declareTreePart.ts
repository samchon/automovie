import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { standingBodyGroup } from "../part-templates/standingBodyGroup";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { bearingPoint } from "../part-templates/bearingPoint";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { droopingAxis } from "../part-templates/droopingAxis";
import { leaningFrame } from "../part-templates/leaningFrame";
import { roundRod } from "../part-templates/roundRod";
import { TREE_BANDS } from "../vegetation-geometry/TREE_BANDS";
import { TREE_BREAST_HEIGHT } from "../vegetation-geometry/TREE_BREAST_HEIGHT";
import { TREE_FORMS } from "../vegetation-geometry/TREE_FORMS";
import { TREE_JENKINS } from "../vegetation-geometry/TREE_JENKINS";
import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";

type Measure = IStandingBodies.Measure;

/** Specific gravity of each kind's wood, its dry mass by its green volume, estimated. */
const GRAVITY: Readonly<Record<AutoMovieArchetypeTree.Kind, number>> = {
  whiteOak: 0.6,
  douglasFir: 0.45,
};

/** Tapered bole with root-collar flare for high-detail tree trunks. */
const TRUNK_DRESS = turnedForm([
  [1, 0],
  [0.98, 0.08],
  [0.94, 0.25],
  [0.92, 0.7],
  [0.95, 0.94],
  [0.9, 1],
]);

/**
 * A round trunk under a ball that stands for the crown, with lower branches that each bend
 * where they leave the trunk.
 *
 * The published biomass equations of the kind give the mass and the trunk's share of it from
 * the diameter at breast height. The lower branches weigh what their own green wood does, on
 * top of it.
 */
export function declareTreePart(
  input: AutoMovieArchetypeTree.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeTree.Kind = input.kind ?? "whiteOak";
  const bands = TREE_BANDS[kind];
  const height = input.height ?? bandMiddle(bands.height);
  const dbh = input.dbh ?? bandMiddle(bands.dbh);
  const base: Measure = {
    operator: "*",
    left: height,
    right: input.crownBase ?? bandMiddle(bands.crownBase),
  };
  const radius = scaled(0.5, dbh);
  const crown = scaled(0.5, difference(height, base));
  const wood: string = input.material ?? "wood";
  const colors = { ...TREE_FORMS[kind].colors, ...input.colors };
  const divergence: number = input.divergence ?? 137.5;
  const form = TREE_FORMS[kind];
  const spread = input.form?.root?.spread ?? form.root?.spread ?? 1;
  const spreadRatio = input.form?.wood?.width ?? form.wood.width ?? 1;
  const reach = scaled(spreadRatio, crown);
  const leaf = { ...form.leaf, ...input.form?.leaf };
  const drawn = { type: "drawing" } as const;
  const bark = { material: wood, color: colors.bark, weight: drawn };
  // Four flared roots and three tiers of tapering limbs share the bole's axis.
  type Tier = NonNullable<IStandingBodies.IBody["solidGroups"]>[number];
  const rootBearing = sum<string>(45, scaled<string>(90, { dimension: "{root}" }));
  const roots: Tier = {
    index: "root",
    count: { name: "roots", value: 4, least: 1, reason: "The bole flares in four directions." },
    solids: {
      "root{root}": {
        ...bark,
        shape: roundRod(scaled(spread, radius), scaled(0.28, radius), scaled(0.06, radius)),
        at: bearingPoint(rootBearing, scaled(0.6, radius), scaled(0.28, radius)),
        turn: leaningFrame(rootBearing, 90),
      },
    },
  };
  const tier = (lateral: boolean): Tier => {
    const k = { dimension: "{limb}" } as const;
    const bearing = scaled<string>(k, lateral ? 90 : divergence);
    const level = sum<string>(base, scaled<string>(lateral ? 1 : sum<string>(0.3, scaled<string>(0.09, k)), crown));
    const span = lateral
      ? scaled(0.62, crown)
      : scaled<string>(
          scaled<string>(0.75, kind === "douglasFir" ? difference<string>(1, quotient<string>(k, 18)) : 0.7),
          reach,
        );
    const angle = lateral ? 90 : difference(90, leaf.pitch);
    const at: IStandingBodies.Point = [0, level, 0];
    const turn = leaningFrame(bearing, angle);
    const limb: IStandingBodies.Solid = {
      ...bark,
      at,
      shape: roundRod(span, scaled(0.22, radius), scaled(0.04, radius)),
      turn,
    };
    const leaves: IStandingBodies.Solid = {
      material: "plant", color: colors.leaf, weight: drawn,
      at,
      turn,
      origin: [0, scaled(-1, span), 0],
      shape: {
        type: "ellipsoid",
        radii: {
          x: lateral ? scaled(0.38, crown) : sum(scaled(0.21, crown), scaled(leaf.width, scaled(0.05, crown))),
          y: lateral ? scaled(0.38, crown) : sum(scaled(0.24, crown), scaled(leaf.length, scaled(0.04, crown))),
          z: lateral ? scaled(0.48, crown) : scaled(0.2, crown),
        },
        latitudes: 8, longitudes: 16,
      },
    };
    return {
      index: "limb",
      first: lateral ? 0 : 4,
      count: {
        name: lateral ? "lateral" : "upper",
        value: lateral ? 4 : 8,
        least: 1,
        reason: "Four boughs carry each tier of the crown.",
      },
      solids: { "limb{limb}": limb, "leaves{limb}": leaves },
    };
  };

  const { b0, b1, stemWood, stemBark } = TREE_JENKINS[kind];
  // The equations read the number of centimetres, not a length.
  const centimetres: Measure = scaled(100, quotient(dbh, 1));
  const component = ([constant, slope]: readonly [number, number]): Measure => ({
    function: "exp",
    of: sum(constant, { operator: "/", left: slope, right: centimetres }),
  });
  const wet = sum(1, input.moisture ?? bandMiddle(bands.moisture));
  const mass: Measure = input.massKg ?? {
    operator: "*",
    left: {
      function: "exp",
      of: sum(b0, scaled(b1, { function: "ln", of: centimetres })),
    },
    right: wet,
  };
  const trunkMass: Measure = {
    operator: "*",
    left: mass,
    right: sum(component(stemWood), component(stemBark)),
  };

  const stated: number = input.branches ?? 0;
  const branchHeight = input.branchHeight ?? 2.2;
  const branchGap = input.branchGap ?? 0.6;
  const branchLength = input.branchLength ?? 2.4;
  const branchDiameter = input.branchDiameter ?? 0.14;
  const seatOut = input.seatOut ?? 0.5;
  const bend = input.branchBend ?? 18;
  const branchRadius = scaled(0.5, branchDiameter);
  const strength = input.rupture === undefined
    ? {}
    : { bears: { rupture: input.rupture, root: [0, 0, 0] as const } };
  const green = scaled(1000, scaled(GRAVITY[kind], wet));

  const bodies: Record<string, IStandingBodies.IBody> = {
    trunk: {
      solidGroups: [roots, tier(true), tier(false)],
      solids: {
        trunk: {
          shape: roundRod(base, radius),
          material: wood,
          color: colors.bark,
          weight: { type: "measured", kg: trunkMass },
          drawing: input.drawing ?? TRUNK_DRESS,
        },
        leader: {
          ...bark,
          shape: roundRod(scaled(2, crown), radius, scaled(0.08, radius)),
          at: [0, base, 0],
        },
        crown: {
          opacity: 0,
          shape: { type: "sphere", radius: crown },
          at: [0, sum(base, crown), 0],
          material: "plant",
          color: colors.leaf,
          weight: { type: "measured", kg: difference(mass, trunkMass) },
        },
      },
      ports: { crownTop: { at: [0, height, 0] } },
      sites: {
        trunk: {
          at: [0, TREE_BREAST_HEIGHT, radius],
          turn: PART_FRAMES.Y_TO_POS_Z,
          surface: { type: "point" },
        },
      },
    },
  };
  const tree = declareStandingBodies({ base: "trunk", bodies }, "growth");
  const k = { dimension: "{branch}" } as const;
  const bearing = scaled<string>(k, divergence);
  const level = sum<string>(branchHeight, scaled<string>(k, branchGap));
  const root = bearingPoint(bearing, radius, level);
  const branch: IStandingBodies.IBody = {
    solids: {
      branch: {
        shape: roundRod(branchLength, branchRadius),
        at: root,
        turn: leaningFrame(bearing, 90),
        material: wood,
        color: colors.bark,
        weight: { type: "density", kgPerM3: green },
        // Local +Y runs along the branch and -Z points upward.
        sites: {
          [`branch{branch}`]: {
            ...strength,
            at: [0, scaled(0.5, branchLength), 0],
            turn: SITE_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
            surface: { type: "span", length: branchLength, radius: branchRadius },
          },
          [`seat{branch}`]: {
            ...strength,
            at: [0, seatOut, scaled(-1, branchRadius)],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            surface: {
              type: "rectangle",
              width: branchDiameter,
              depth: seatOut,
              frame: {
                position: { x: 0, y: 0, z: scaled(-0.5, seatOut) },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          },
        },
      },
    },
    ports: {
      [`branch{branch}Tip`]: {
        at: bearingPoint(bearing, sum(radius, branchLength), level),
      },
    },
  };
  return {
    ...tree,
    groups: [...(tree.groups ?? []), {
      count: { name: "branches", value: stated, least: 0, most: MOST_COPIES, reason: "A tree can have a bare trunk." },
      index: "branch",
      atFirst: standingBodyGroup({
        base: "trunk",
        bodies: {
          trunk: {
            sites: {
              bole: {
                at: [0, scaled(0.5, base), 0],
                turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
                surface: { type: "span", length: base, radius },
              },
            },
          },
        },
      }),
      each: standingBodyGroup({
        base: "trunk",
        bodies: { trunk: {}, "branch{branch}": branch },
        joints: {
          "branch{branch}Bend": {
            type: "hinge", parent: "trunk", child: "branch{branch}",
            at: root, turn: droopingAxis(bearing), range: [scaled(-1, bend), bend],
          },
        },
      }, "growth"),
    }],
  };
}
