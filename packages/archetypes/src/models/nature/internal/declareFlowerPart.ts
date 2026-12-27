import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { bandMiddle } from "../../../internal/authored-measures/bandMiddle";
import { difference } from "../../../internal/authored-measures/difference";
import { scaled } from "../../../internal/authored-measures/scaled";
import type { IStandingBodies } from "../../../internal/part-templates/IStandingBodies";
import { PART_FRAMES } from "../../../internal/part-templates/PART_FRAMES";
import { declareStandingBodies } from "../../../internal/part-templates/declareStandingBodies";
import { followingJoint } from "../../../internal/part-templates/followingJoint";
import { leaningFrame } from "../../../internal/part-templates/leaningFrame";
import { roundRod } from "../../../internal/part-templates/roundRod";
import { FLOWER_BANDS } from "../../../internal/plant-geometry/FLOWER_BANDS";
import { FLOWER_PROPORTIONS } from "../../../internal/plant-geometry/FLOWER_PROPORTIONS";
import type { AutoMovieArchetypeFlower } from "../AutoMovieArchetypeFlower";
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
  const height = input.height ?? bandMiddle(FLOWER_BANDS.height);
  const bloom = input.bloom ?? bandMiddle(FLOWER_BANDS.bloom);
  const leaf = input.leaf ?? bandMiddle(FLOWER_BANDS.leaf);
  const green: string = input.material ?? "plant";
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
        Array.from({ length: form.leaves }, (_, k: number) => [
          `leaf${k}`,
          {
            shape: {
              type: "box" as const,
              width: leafWidth,
              height: leaf,
              depth: form.leafThickness,
            },
            origin: [0, scaled(-0.5, leaf), 0] as const,
            turn: leaningFrame((360 * k) / form.leaves, 90 - form.leafRise),
            material: green,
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
                share: 2,
              },
              disc: {
                shape: roundRod(form.discThickness, scaled(form.disc, radius)),
                at: [0, stem, 0],
                origin: [0, -form.rayThickness, 0],
                turn: tilted,
                material: "plant",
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
    base: "ground",
    bodies,
    joints,
    totalKg: input.massKg ?? 0.00213,
    rig: {
      couplings: Array.from({ length: LINKS - 2 }, (_, k: number) =>
        followingJoint(`stemBend${k + 2}`, "stemBend", 1),
      ),
    },
  });
}
