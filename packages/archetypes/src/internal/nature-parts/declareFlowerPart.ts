import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { quotient } from "../authored-measures/quotient";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { scaled } from "../authored-measures/scaled";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { followingJoint } from "../part-templates/followingJoint";
import { leaningFrame } from "../part-templates/leaningFrame";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { roundRod } from "../part-templates/roundRod";
import { FLOWER_BANDS } from "../plant-geometry/FLOWER_BANDS";
import { FLOWER_COLORS } from "../plant-geometry/FLOWER_COLORS";
import { FLOWER_LAWS } from "../plant-geometry/FLOWER_LAWS";
import { FLOWER_UNITS } from "../plant-geometry/FLOWER_UNITS";
import { FLOWER_PROPORTIONS } from "../plant-geometry/FLOWER_PROPORTIONS";
import type { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { kiteOutline } from "./kiteOutline";

/** Links that follow the bow of the stem, of which the first stands on the ground hinge. */
const LINKS: number = 4;

/** Degrees through which the whole stem bows either way, estimated. */
const BOW: number = 90;

/**
 * A stem of links that leans on the ground and bows along its height, with a tilted bloom on
 * its end and leaves that stay on the ground.
 */
export function declareFlowerPart(
  input: AutoMovieArchetypeFlower.IPartParams = {},
): IAutoMoviePartAssembly {
  const form: AutoMovieArchetypeFlower.IForm = {
    ...FLOWER_PROPORTIONS,
    ...input.form,
  };
  return declareDrawnPart<AutoMovieArchetypeFlower.Dimension>(
    { family: "flower", units: FLOWER_UNITS, laws: FLOWER_LAWS },
    {
      height: input.height ?? bandMiddle(FLOWER_BANDS.height),
      bloom: input.bloom ?? bandMiddle(FLOWER_BANDS.bloom),
      leaf: input.leaf ?? bandMiddle(FLOWER_BANDS.leaf),
      mass: input.massKg ?? 0.00213,
      tilt: form.tilt,
    },
    (size) => build(input, form, size),
  );
}

function build(
  input: AutoMovieArchetypeFlower.IPartParams,
  form: AutoMovieArchetypeFlower.IForm,
  { height, radius, rise, leaf, mass, tilt }: Readonly<Record<AutoMovieArchetypeFlower.Dimension, IStandingBodies.Measure>>,
): IAutoMoviePartAssembly {
  const green: string = input.material ?? "plant";
  const colors = { ...FLOWER_COLORS, ...input.colors };
  const leafWidth = scaled(form.leafWidth, leaf);
  // The upper edge of the tilted bloom's back reaches the height.
  const stem = difference(height, rise);
  const link = scaled(quotient<never>(1, LINKS), stem);
  const tilted = leaningFrame(0, tilt);

  // The leaf has a point at either end unless the widest section is already there.
  const rises = { operator: ">", left: form.leafWidest, right: 0 } as const;
  const narrows = { operator: ">", left: 1, right: form.leafWidest } as const;
  const leaves = (
    profile: "base" | "middle" | "tip",
    enabled: NonNullable<IAutoMoviePartAssembly.IGroup["enabled"]>,
  ): NonNullable<IStandingBodies.IBody["solidGroups"]>[number] => ({
    index: "leaf",
    count: {
      name: "leaves", value: form.leaves, least: 0, most: MOST_COPIES,
      reason: "A flower can be leafless.",
    },
    enabled,
    solids: {
      "leaf{leaf}": {
        shape: {
          type: "convex",
          points: [
            ...(profile === "base" ? [] : [{ x: 0, y: scaled(-0.5, leaf), z: 0 }]),
            ...[-0.5, 0.5].flatMap((side) => [-0.5, 0.5].map((face) => ({
              x: scaled(side, leafWidth),
              y: difference(scaled(form.leafWidest, leaf), scaled(0.5, leaf)),
              z: scaled(face, form.leafThickness),
            }))),
            ...(profile === "tip" ? [] : [{ x: 0, y: scaled(0.5, leaf), z: 0 }]),
          ],
        },
        origin: [0, scaled(-0.5, leaf), 0],
        turn: leaningFrame(
          {
            operator: "/",
            left: scaled({ dimension: "{leaf}" }, 360),
            right: { dimension: "{leaf.count}" },
          },
          difference(90, form.leafRise),
        ),
        material: green,
        color: colors.leaf,
        share: 1,
        drawing: kiteOutline(leaf, leafWidth, form.leafThickness, form.leafWidest, profile),
      },
    },
  });
  const bodies: Record<string, IStandingBodies.IBody> = {
    ground: {
      solidGroups: [
        leaves("base", difference<never>(1, rises)),
        leaves("middle", scaled<never>(rises, narrows)),
        leaves("tip", difference<never>(1, narrows)),
      ],
    },
  };
  const joints: Record<string, IStandingBodies.IJoint> = {
    stem: {
      type: "hinge",
      parent: "ground",
      child: "stem0",
      turn: PART_FRAMES.Y_TO_POS_X,
      range: [-90, 90],
    },
  };
  for (let k: number = 0; k < LINKS; ++k) {
    const last: boolean = k === LINKS - 1;
    bodies[`stem${k}`] = {
      solids: {
        stem: {
          shape: roundRod(link, form.stemRadius),
          at: [0, scaled(k, link), 0],
          material: green,
          color: colors.stem,
          share: 1,
          ...(k === 0 ? { drawing: input.drawing } : {}),
        },
        ...(last
          ? {
              rays: {
                shape: roundRod(form.rayThickness, radius),
                at: [0, stem, 0],
                turn: tilted,
                material: "petal",
                color: colors.rays,
                share: 2,
              },
              disc: {
                shape: roundRod(form.discThickness, scaled(form.disc, radius)),
                at: [0, stem, 0],
                origin: [0, scaled(-1, form.rayThickness), 0],
                turn: tilted,
                material: "plant",
                color: colors.disc,
                share: 2,
              },
            }
          : {}),
      },
      ...(last
        ? {
            sites: {
              bloom: {
                at: [0, stem, 0],
                turn: tilted,
                surface: { type: "round", radius },
              },
            },
          }
        : {}),
    };
    if (k > 0)
      joints[k === 1 ? "stemBend" : `stemBend${k}`] = {
        type: "hinge",
        parent: `stem${k - 1}`,
        child: `stem${k}`,
        at: [0, scaled(k, link), 0],
        turn: PART_FRAMES.Y_TO_POS_X,
        range: [quotient(-BOW, difference(LINKS, 1)), quotient(BOW, difference(LINKS, 1))],
        ...(k > 1 ? { drive: "follower" as const } : {}),
      };
  }
  return declareStandingBodies({
    base: "ground",
    bodies,
    joints,
    totalKg: mass,
    rig: {
      couplings: Array.from({ length: LINKS - 2 }, (_, k: number) =>
        followingJoint(`stemBend${k + 2}`, "stemBend", 1),
      ),
    },
  }, "growth");
}
