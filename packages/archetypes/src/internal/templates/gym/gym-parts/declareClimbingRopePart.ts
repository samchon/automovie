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
    matter,
  } = input;
  const colors = { ...SUSPENDED_COLORS.climbingRope, ...input.colors };
  const radius: Measure = MEASURE.times(0.5, diameter);
  const dress = dressOf(SUSPENDED_DRESSES.climbingRope, "rope");

  const hangLength: Measure = MEASURE.less(anchor, radius);
  const slack: Measure = MEASURE.less(length, anchor);
  if (matter !== undefined) {
    const rest: Measure = MEASURE.plus(slack, radius);
    const foot: Measure = MEASURE.less(anchor, length);
    const isClear = { axis: "rope", option: "clear" };
    const isLying = { axis: "rope", option: "lying" };
    const ropeAssembly = (
      shape: IStandingBodies.ISolid["shape"],
      lineLength: Measure,
      lineMidY: Measure,
    ): IAutoMoviePartAssembly => {
      const anchorFrame = AutoMovieArchetypePart.frame(
        {
          base: { frame: { type: "turns", xyz: [0, 0, 0], turns: [] }, accepts: "both" },
          anchor: { frame: { type: "turns", xyz: [0, anchor, 0], turns: [] }, accepts: "support" },
          line: { frame: { xyz: [0, lineMidY, 0], xyzw: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y }, accepts: "support" },
        },
        {
          anchor: { frame: { type: "turns", xyz: [0, anchor, 0], turns: [] }, surface: { type: "point" } },
          line: {
            frame: { xyz: [0, lineMidY, 0], xyzw: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y },
            surface: { type: "span", length: lineLength, radius },
            holds: { turnX: { type: "open" } },
          },
        },
      );
      const cordLeaf = AutoMovieArchetypePart.leaf({
        element: {
          shape,
          material: "fabric",
          color: colors.rope,
          weight: { type: "measured", kg: massKg },
        },
        ports: {
          anchor: { frame: { type: "turns", xyz: [0, anchor, 0], turns: [] }, accepts: "base" },
        },
        yields: { type: "cord", matter },
      });
      return AutoMovieArchetypePart.assemble({
        base: "anchor",
        uses: {
          anchor: AutoMovieArchetypePart.use(anchorFrame),
          rope: AutoMovieArchetypePart.use(cordLeaf),
        },
        joins: {
          rope: AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref("anchor", "anchor"),
            AutoMovieArchetypePart.ref("rope", "anchor"),
          ),
        },
        ports: {
          base: AutoMovieArchetypePart.ref("anchor", "base"),
          anchor: AutoMovieArchetypePart.ref("anchor", "anchor"),
          line: AutoMovieArchetypePart.ref("anchor", "line"),
        },
        sites: {
          anchor: AutoMovieArchetypePart.ref("anchor", "anchor"),
          line: AutoMovieArchetypePart.ref("anchor", "line"),
        },
      });
    };
    const clearCord = ropeAssembly(
      { type: "path", radius, points: [{ x: 0, y: anchor, z: 0 }, { x: 0, y: foot, z: 0 }] },
      length,
      MEASURE.plus(foot, MEASURE.times(0.5, length)),
    );
    const lyingCord = ropeAssembly(
      { type: "path", radius, points: [{ x: 0, y: anchor, z: 0 }, { x: 0, y: radius, z: 0 }, { x: 0, y: radius, z: rest }] },
      hangLength,
      MEASURE.times(0.5, MEASURE.plus(anchor, radius)),
    );
    const rope = AutoMovieArchetypePart.assemble({
      base: "clear",
      uses: { clear: AutoMovieArchetypePart.use(clearCord, { when: isClear }), lying: AutoMovieArchetypePart.use(lyingCord, { when: isLying }) },
      joins: {},
      variants: [
        { when: isClear, ...forwarded("clear", clearCord) },
        { when: isLying, base: "lying", ...forwarded("lying", lyingCord) },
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
