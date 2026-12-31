import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeClimbingRope } from "../../../../templates/gym/AutoMovieArchetypeClimbingRope";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { chosenBySize } from "../part-templates/chosenBySize";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { forwarded } from "../part-templates/mechanism/forwarded";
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
  const radius: Measure = MEASURE.times(0.5, diameter);
  const dress = dressOf(SUSPENDED_DRESSES.climbingRope, "rope");

  const hangLength: Measure = MEASURE.less(anchor, radius);
  const slack: Measure = MEASURE.less(length, anchor);
  const lying = declareStandingBodies({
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
            ...strutBetween([0, radius, 0], [0, radius, MEASURE.plus(slack, radius)], radius),
          },
        },
        sites: {
          anchor: {
            at: [0, anchor, 0],
            surface: { type: "point" },
          },
          line: {
            at: [0, MEASURE.times(0.5, MEASURE.plus(anchor, radius)), 0],
            turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
            surface: { type: "span", length: hangLength, radius },
            holds: { turnX: { type: "open" } },
          },
        },
      },
    },
    totalKg: massKg,
  });

  const foot: Measure = MEASURE.less(anchor, length);
  const clear = declareStandingBodies({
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
            at: [0, MEASURE.plus(foot, MEASURE.times(0.5, length)), 0],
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

  const isClear = { axis: "rope", option: "clear" };
  const isLying = { axis: "rope", option: "lying" };
  const rope = AutoMovieArchetypePart.assemble({
    base: "clear",
    uses: { clear: AutoMovieArchetypePart.use(clear, { when: isClear }), lying: AutoMovieArchetypePart.use(lying, { when: isLying }) },
    joins: {},
    variants: [
      { when: isClear, ...forwarded("clear", clear) },
      { when: isLying, base: "lying", ...forwarded("lying", lying) },
    ],
  });
  const options = chosenBySize({
    family: "climbingRope",
    axis: "rope",
    zero: "clear",
    more: "lying",
    dimension: "ropeOnFloor",
    unit: "m",
    size: MEASURE.most(slack, 0),
    source: "A rope longer than its anchor is high lies on the floor with the rest of it.",
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(rope, options) },
    joins: {},
    ...forwarded("drawn", rope),
  });
}
