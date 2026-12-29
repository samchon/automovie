import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { builtCount } from "../authored-measures/builtCount";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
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
import { turnedFrame } from "../part-templates/turnedFrame";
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
  const canopy: Record<string, IStandingBodies.Solid> = {};
  const drawn = { type: "drawing" } as const;
  const bark = { material: wood, color: colors.bark, weight: drawn };
  // Four flared roots and three tiers of tapering limbs share the bole's axis.
  for (let k = 0; k < 4; ++k) {
    const bearing = 45 + 90 * k;
    canopy[`root${k}`] = {
      ...bark,
      shape: roundRod(scaled(spread, radius), scaled(0.28, radius), scaled(0.06, radius)),
      at: bearingPoint(bearing, scaled(0.6, radius), scaled(0.28, radius)),
      turn: leaningFrame(bearing, 90),
    };
  }
  canopy.leader = { ...bark, shape: roundRod(scaled(2, crown), radius, scaled(0.08, radius)), at: [0, base, 0] };
  for (let k = 0; k < 12; ++k) {
    // Four lateral boughs carry the widest tier. Upper tiers spiral toward
    // the leader. Their terminal foliage remains inside the crown envelope.
    const lateral = k < 4;
    const bearing = lateral ? 90 * k : k * divergence;
    const level = sum(base, scaled(lateral ? 1 : 0.3 + 0.09 * k, crown));
    const span = lateral
      ? scaled(0.62, crown)
      : scaled((kind === "douglasFir" ? 1 - k / 18 : 0.7) * 0.75, reach);
    const angle = lateral ? 90 : 90 - leaf.pitch;
    canopy[`limb${k}`] = {
      ...bark,
      at: [0, level, 0],
      shape: roundRod(span, scaled(0.22, radius), scaled(0.04, radius)),
      turn: leaningFrame(bearing, angle),
    };
    canopy[`leaves${k}`] = {
      material: "plant", color: colors.leaf, weight: drawn,
      at: bearingPoint(bearing, scaled(Math.sin(angle * Math.PI / 180), span),
        sum(level, scaled(Math.cos(angle * Math.PI / 180), span))),
      shape: {
        type: "ellipsoid",
        radii: {
          x: lateral ? scaled(0.38, crown) : scaled(0.21 + 0.05 * leaf.width, crown),
          y: lateral ? scaled(0.48, crown) : scaled(0.24 + 0.04 * leaf.length, crown),
          z: lateral ? scaled(0.38, crown) : scaled(0.2, crown),
        },
        latitudes: 8, longitudes: 16,
      },
      ...(lateral ? {} : { turn: leaningFrame(bearing, angle) }),
    };
  }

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
  const count: number = builtCount(stated, 0);
  const branchHeight = input.branchHeight ?? 2.2;
  const branchGap = input.branchGap ?? 0.6;
  const branchLength = input.branchLength ?? 2.4;
  const branchDiameter = input.branchDiameter ?? 0.14;
  const seatOut = input.seatOut ?? 0.5;
  const bend = input.branchBend ?? 18;
  const branchRadius = scaled(0.5, branchDiameter);
  const green = scaled(1000 * GRAVITY[kind], wet);

  const bodies: Record<string, IStandingBodies.IBody> = {
    trunk: {
      solids: {
        trunk: {
          shape: roundRod(base, radius),
          material: wood,
          color: colors.bark,
          weight: { type: "measured", kg: trunkMass },
          drawing: input.drawing ?? TRUNK_DRESS,
        },
        ...canopy,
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
        bole: {
          at: [0, scaled(0.5, base), 0],
          turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
          surface: { type: "span", length: base, radius },
        },
      },
    },
  };
  const joints: Record<string, IStandingBodies.IJoint> = {};
  for (let k: number = 0; k < count; ++k) {
    const bearing: number = divergence * k;
    const level = sum(branchHeight, scaled(k, branchGap));
    const root: IStandingBodies.Point = bearingPoint(bearing, radius, level);
    bodies[`branch${k}`] = {
      solids: {
        branch: {
          shape: roundRod(branchLength, branchRadius),
          at: root,
          turn: leaningFrame(bearing, 90),
          material: wood,
          color: colors.bark,
          weight: { type: "density", kgPerM3: green },
        },
      },
      ports: {
        [`branch${k}Tip`]: {
          at: bearingPoint(bearing, sum(radius, branchLength), level),
        },
      },
      sites: {
        [`branch${k}`]: {
          at: bearingPoint(
            bearing,
            sum(radius, scaled(0.5, branchLength)),
            level,
          ),
          turn: turnedFrame("y", bearing - 90),
          surface: {
            type: "span",
            length: branchLength,
            radius: branchRadius,
          },
        },
        [`seat${k}`]: {
          at: bearingPoint(
            bearing,
            sum(radius, seatOut),
            sum(level, branchRadius),
          ),
          turn: turnedFrame("y", bearing),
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
    };
    joints[`branch${k}Bend`] = {
      type: "hinge",
      parent: "trunk",
      child: `branch${k}`,
      at: root,
      turn: droopingAxis(bearing),
      range: [scaled(-1, bend), bend],
    };
  }
  return declareStandingBodies({
    counts: {
      branches: { count: stated, least: 0, reason: "A tree can have a bare trunk." },
    },
    base: "trunk", bodies, joints,
  }, "growth");
}
