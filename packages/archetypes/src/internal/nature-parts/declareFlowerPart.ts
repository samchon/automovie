import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { builtCount } from "../authored-measures/builtCount";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { followingJoint } from "../part-templates/followingJoint";
import { leaningFrame } from "../part-templates/leaningFrame";
import { roundRod } from "../part-templates/roundRod";
import { FLOWER_BANDS } from "../plant-geometry/FLOWER_BANDS";
import { FLOWER_COLORS } from "../plant-geometry/FLOWER_COLORS";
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
  const leaves: number = builtCount(form.leaves, 0);
  const height = input.height ?? bandMiddle(FLOWER_BANDS.height);
  const bloom = input.bloom ?? bandMiddle(FLOWER_BANDS.bloom);
  const leaf = input.leaf ?? bandMiddle(FLOWER_BANDS.leaf);
  const green: string = input.material ?? "plant";
  const colors = { ...FLOWER_COLORS, ...input.colors };
  const radius = scaled(0.5, bloom);
  const leafWidth = scaled(form.leafWidth, leaf);
  // The upper edge of the tilted bloom's back reaches the height.
  const stem: IStandingBodies.Measure = difference(height, {
    operator: "*",
    left: radius,
    right: { function: "sin", of: form.tilt },
  });
  const link = scaled(1 / LINKS, stem);
  const tilted: IStandingBodies.Turn = leaningFrame(0, form.tilt);

  const bodies: Record<string, IStandingBodies.IBody> = {
    ground: {
      solids: Object.fromEntries(
        Array.from({ length: leaves }, (_, k: number) => [
          `leaf${k}`,
          {
            shape: {
              type: "convex" as const,
              points: [
                ...(form.leafWidest > 0 ? [{ x: 0, y: scaled(-0.5, leaf), z: 0 }] : []),
                ...[-0.5, 0.5].flatMap((side) => [-0.5, 0.5].map((face) => ({
                  x: scaled(side, leafWidth),
                  y: scaled(form.leafWidest - 0.5, leaf),
                  z: face * form.leafThickness,
                }))),
                { x: 0, y: scaled(0.5, leaf), z: 0 },
              ],
            },
            origin: [0, scaled(-0.5, leaf), 0] as const,
            turn: leaningFrame((360 * k) / leaves, 90 - form.leafRise),
            material: green,
            color: colors.leaf,
            share: 1,
            drawing: kiteOutline(
              leaf,
              leafWidth,
              form.leafThickness,
              form.leafWidest,
            ),
          },
        ]),
      ),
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
                origin: [0, -form.rayThickness, 0],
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
        range: [-BOW / (LINKS - 1), BOW / (LINKS - 1)],
        ...(k > 1 ? { drive: "follower" as const } : {}),
      };
  }
  return declareStandingBodies({
    counts: {
      leaves: { count: form.leaves, least: 0, reason: "A flower can be leafless." },
    },
    base: "ground",
    bodies,
    joints,
    totalKg: input.massKg ?? 0.00213,
    rig: {
      couplings: Array.from({ length: LINKS - 2 }, (_, k: number) =>
        followingJoint(`stemBend${k + 2}`, "stemBend", 1),
      ),
    },
  }, "growth");
}
