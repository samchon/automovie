import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { SUSPENDED_COLORS } from "../suspended-apparatus/SUSPENDED_COLORS";
import { SUSPENDED_DRESSES } from "../suspended-apparatus/SUSPENDED_DRESSES";

type Measure = IStandingBodies.Measure;

/**
 * A thick rope hung from an overhead anchor along `+Y`, with its excess tail lying on the
 * floor toward `+Z` when longer than the anchor height, or swinging about the anchor when
 * clear of the floor.
 */
export function declareClimbingRopePart(
  input: AutoMovieArchetypeClimbingRope.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    anchor = 5,
    length = 4,
    diameter = 0.04,
    massKg = 3.6,
  } = input;
  const colors = { ...SUSPENDED_COLORS.climbingRope, ...input.colors };
  const radius: Measure = M.times(0.5, diameter);
  const dress = dressOf(SUSPENDED_DRESSES.climbingRope, "rope");

  const lies: boolean =
    typeof length === "number" && typeof anchor === "number" && length > anchor;

  if (lies) {
    const hangLength: Measure = M.less(anchor, radius);
    const rest: Measure = M.plus(M.less(length, anchor), radius);
    return declareStandingBodies({
      base: "rope",
      bodies: {
        rope: {
          solids: {
            rope: {
              material: "fabric",
              color: colors.rope,
              weight: { type: "allocated" },
              shape: roundRod(hangLength, radius),
              at: [0, radius, 0],
              drawing: dress,
            },
            tail: {
              material: "fabric",
              color: colors.rope,
              weight: { type: "allocated" },
              ...strutBetween([0, radius, 0], [0, radius, rest], radius),
            },
          },
          sites: {
            anchor: {
              at: [0, anchor, 0],
              surface: { type: "point" },
            },
            line: {
              at: [0, M.times(0.5, M.plus(anchor, radius)), 0],
              turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
              surface: { type: "span", length: hangLength, radius },
              holds: { turnX: { type: "open" } },
            },
          },
        },
      },
      totalKg: massKg,
    });
  }

  const foot: Measure = M.less(anchor, length);
  return declareStandingBodies({
    base: "anchor",
    bodies: {
      anchor: {
        sites: {
          anchor: {
            at: [0, anchor, 0],
            surface: { type: "point" },
          },
        },
      },
      swung: {},
      rope: {
        solids: {
          rope: {
            material: "fabric",
            color: colors.rope,
            weight: { type: "allocated" },
            shape: roundRod(length, radius),
            at: [0, foot, 0],
            drawing: dress,
          },
        },
        sites: {
          line: {
            at: [0, M.plus(foot, M.times(0.5, length)), 0],
            turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
            surface: { type: "span", length, radius },
            holds: { turnX: { type: "open" } },
          },
        },
      },
    },
    joints: {
      swing: {
        type: "hinge",
        parent: "anchor",
        child: "swung",
        at: [0, anchor, 0],
        turn: PART_FRAMES.Y_TO_POS_X,
        range: [-90, 90],
      },
      sway: {
        type: "hinge",
        parent: "swung",
        child: "rope",
        at: [0, anchor, 0],
        turn: PART_FRAMES.Y_TO_POS_Z,
        range: [-90, 90],
      },
    },
    totalKg: massKg,
  });
}
