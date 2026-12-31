import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeResistanceBand } from "../../../../templates/gym/AutoMovieArchetypeResistanceBand";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { chosenBySize } from "../part-templates/chosenBySize";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { roundRod } from "../part-templates/roundRod";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { STRENGTH_COLORS } from "../strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../strength-equipment/STRENGTH_DRESSES";
import { checkEquipmentOptions } from "./checkEquipmentOptions";

type Measure = IStandingBodies.Measure;

/**
 * An elastic resistance band: either a closed flat loop running along `+Z` from its near bend
 * at the origin, or a round tube with two handles along `X`.
 */
export function declareResistanceBandPart(
  input: AutoMovieArchetypeResistanceBand.IPartParams = {},
): IAutoMoviePartAssembly {
  const colors = { ...STRENGTH_COLORS.resistanceBand, ...input.colors };
  const dress = (piece: string) => dressOf(STRENGTH_DRESSES.resistanceBand, piece);

  if (input.kind === "tube" || (input.kind === undefined && input.handleLength !== undefined)) {
    const length: Measure = input.length ?? 1.2;
    const stretch: Measure = input.stretch ?? 1.5;
    const diameter: Measure = input.diameter ?? 0.012;
    const handleLength: Measure = input.handleLength ?? 0.13;
    const handleDiameter: Measure = input.handleDiameter ?? 0.032;
    const strap: Measure = input.strap ?? 0.09;
    const strapDiameter: Measure = input.strapDiameter ?? MEASURE.times(0.5, handleDiameter);
    const massKg: Measure = input.massKg ?? 0.35;
    const pull: Measure | undefined = input.pull;

    const radius: Measure = MEASURE.times(0.5, diameter);
    const handleRadius: Measure = MEASURE.times(0.5, handleDiameter);
    const strapRadius: Measure = MEASURE.times(0.5, strapDiameter);
    const level: Measure = MEASURE.most(radius, handleRadius);
    const reach: Measure = MEASURE.plus(MEASURE.times(0.5, length), strap);
    const halfHandle: Measure = MEASURE.times(0.5, handleLength);

    const bodies: Record<string, IStandingBodies.IBody> = {
      center: {
        sites: {
          tread: {
            at: [0, MEASURE.plus(level, radius), 0],
            surface: { type: "rectangle", width: MEASURE.times(0.5, length), depth: diameter },
          },
        },
      },
    };
    const joints: Record<string, IStandingBodies.IJoint> = {};
    const lines: Record<string, IStandingBodies.ILine> = {};
    const halves = [
      { name: "left", side: 1, aimTurn: PART_FRAMES.Y_TO_POS_Z, twistTurn: PART_FRAMES.Y_TO_POS_X },
      { name: "right", side: -1, aimTurn: PART_FRAMES.Y_TO_NEG_Z, twistTurn: PART_FRAMES.Y_TO_NEG_X },
    ] as const;

    for (const { name, side, aimTurn, twistTurn } of halves) {
      const hx: Measure = MEASURE.times(side, reach);
      const joinX: Measure = MEASURE.times(side, MEASURE.times(0.5, length));
      bodies[`${name}Swung`] = {};
      bodies[`${name}Aimed`] = {};
      bodies[`${name}Twisted`] = {};
      bodies[`${name}Handle`] = {
        solids: {
          handle: {
            material: "rubber",
            color: colors.handles,
            weight: { type: "allocated" },
            shape: roundRod(handleLength, handleRadius),
            at: [hx, level, MEASURE.times(-1, halfHandle)],
            turn: PART_FRAMES.Y_TO_POS_Z,
            drawing: dress(`handle-${name}`),
          },
          strapMin: {
            material: "fabric",
            color: colors.handles,
            weight: { type: "allocated" },
            ...strutBetween(
              [joinX, level, 0],
              [hx, level, MEASURE.times(-1, halfHandle)],
              strapRadius,
            ),
          },
          strapMax: {
            material: "fabric",
            color: colors.handles,
            weight: { type: "allocated" },
            ...strutBetween([joinX, level, 0], [hx, level, halfHandle], strapRadius),
          },
        },
        sites: {
          [`${name}Grip`]: {
            at: [hx, level, 0],
            turn: side === 1 ? PART_FRAMES.Y_TO_POS_X : PART_FRAMES.Y_TO_NEG_X,
            surface: { type: "span", length: handleLength, radius: handleRadius },
            holds: { turnX: { type: "open" } },
          },
        },
      };

      joints[`${name}Swing`] = {
        type: "hinge",
        parent: "center",
        child: `${name}Swung`,
        at: [0, level, 0],
        turn: PART_FRAMES.IDENTITY,
        range: "endless",
      };
      joints[`${name}Aim`] = {
        type: "hinge",
        parent: `${name}Swung`,
        child: `${name}Aimed`,
        at: [0, level, 0],
        turn: aimTurn,
        range: "endless",
      };
      joints[`${name}Twist`] = {
        type: "hinge",
        parent: `${name}Aimed`,
        child: `${name}Twisted`,
        at: [0, level, 0],
        turn: twistTurn,
        range: "endless",
      };
      joints[`${name}Stretch`] = {
        type: "slide",
        parent: `${name}Twisted`,
        child: `${name}Handle`,
        at: [hx, level, 0],
        turn: side === 1 ? PART_FRAMES.Y_TO_POS_X : PART_FRAMES.Y_TO_NEG_X,
        range: [0, stretch],
      };

      lines[`tube-${name}`] = {
        material: "rubber",
        color: colors.band,
        density: 1,
        radius,
        from: { on: "center", at: [0, level, 0] },
        to: { on: `${name}Handle`, at: [joinX, level, 0] },
      };
    }

    return declareStandingBodies({
      base: "center",
      bodies,
      joints,
      lines,
      totalKg: massKg,
      rig: {
        symmetries: [
          declareMirrorSymmetry(
            ["Grip", "Swing", "Aim", "Twist", "Stretch"].map(
              (of) => [`left${of}`, `right${of}`] as const,
            ),
            ["leftSwing", "rightSwing", "leftTwist", "rightTwist"],
          ),
        ],
        // At twice the band's length each half is drawn out by its own.
        ...(pull === undefined
          ? {}
          : {
              coordinates: (["leftStretch", "rightStretch"] as const).map((of) => ({
                coordinate: { of },
                stiffness: MEASURE.over(pull, MEASURE.times(0.5, length)),
              })),
            }),
      },
    });
  }

  // Flat loop band
  const length: Measure = input.length ?? 1.0414;
  const stretch: Measure = input.stretch ?? 1.5;
  const width: Measure = input.width ?? 0.04445;
  const thickness: Measure = input.thickness ?? 0.004572;
  const opening: Measure = input.opening ?? 0;
  const massKg: Measure = input.massKg ?? 0.4;
  const pull: Measure | undefined = input.pull;

  const inside: Measure = MEASURE.times(0.5, opening);
  const outside: Measure = MEASURE.plus(inside, thickness);
  const run: Measure = MEASURE.plus(inside, MEASURE.times(0.5, thickness));
  const halfWidth: Measure = MEASURE.times(0.5, width);
  // A band whose two runs lie on each other has no eye at its bends.
  const open = { axis: "loop", option: "open" };

  const nearSites: Record<string, IStandingBodies.ISite> = {
    near: {
      at: [0, outside, 0],
      turn: PART_FRAMES.Y_TO_NEG_Z,
      surface: { type: "span", length: width, radius: outside },
    },
    tread: {
      at: [0, MEASURE.times(2, outside), 0],
      surface: { type: "rectangle", width, depth: MEASURE.times(2, outside) },
    },
    nearLoop: {
      at: [0, outside, 0],
      turn: PART_FRAMES.Y_TO_POS_X,
      surface: { type: "round", radius: inside },
      when: open,
    },
  };
  const farSites: Record<string, IStandingBodies.ISite> = {
    far: {
      at: [0, outside, length],
      turn: PART_FRAMES.Y_TO_POS_Z,
      surface: { type: "span", length: width, radius: outside },
    },
    farLoop: {
      at: [0, outside, length],
      turn: PART_FRAMES.Y_TO_POS_X,
      surface: { type: "round", radius: inside },
      when: open,
    },
  };

  const bandRun = (side: 1 | -1): IStandingBodies.ILine => {
    const y: Measure = MEASURE.plus(outside, MEASURE.times(side, run));
    return {
      material: "rubber",
      color: colors.band,
      density: 1,
      section: { width, thickness, across: { x: 1, y: 0, z: 0 } },
      from: { on: "nearBend", at: [0, y, 0] },
      to: { on: "farBend", at: [0, y, length] },
    };
  };

  const band = declareStandingBodies({
    base: "root",
    bodies: {
      root: {},
      swung: {},
      aimed: {},
      nearBend: {
        solids: {
          bendNear: {
            material: "rubber",
            color: colors.band,
            weight: { type: "allocated" },
            shape: {
              type: "tube",
              arc: { from: 180, to: 360 },
              stations: [
                { y: MEASURE.times(-1, halfWidth), inner: inside, outer: outside },
                { y: halfWidth, inner: inside, outer: outside },
              ],
            },
            at: [0, outside, 0],
            turn: PART_FRAMES.Y_TO_POS_X_ROLL,
            drawing: dress("bend-near"),
          },
        },
        sites: nearSites,
      },
      farBend: {
        solids: {
          bendFar: {
            material: "rubber",
            color: colors.band,
            weight: { type: "allocated" },
            shape: {
              type: "tube",
              arc: { from: 0, to: 180 },
              stations: [
                { y: MEASURE.times(-1, halfWidth), inner: inside, outer: outside },
                { y: halfWidth, inner: inside, outer: outside },
              ],
            },
            at: [0, outside, length],
            turn: PART_FRAMES.Y_TO_POS_X_ROLL,
            drawing: dress("bend-far"),
          },
        },
        sites: farSites,
      },
    },
    joints: {
      swing: {
        type: "hinge",
        parent: "root",
        child: "swung",
        at: [0, outside, 0],
        turn: PART_FRAMES.IDENTITY,
        range: "endless",
      },
      aim: {
        type: "hinge",
        parent: "swung",
        child: "aimed",
        at: [0, outside, 0],
        turn: PART_FRAMES.Y_TO_NEG_X,
        range: "endless",
      },
      twist: {
        type: "hinge",
        parent: "aimed",
        child: "nearBend",
        at: [0, outside, 0],
        turn: PART_FRAMES.Y_TO_POS_Z,
        range: "endless",
      },
      stretch: {
        type: "slide",
        parent: "nearBend",
        child: "farBend",
        at: [0, outside, length],
        turn: PART_FRAMES.Y_TO_POS_Z,
        range: [0, stretch],
      },
    },
    lines: {
      runLower: bandRun(-1),
      runUpper: bandRun(1),
    },
    totalKg: massKg,
    // Twice as long, the band pulls with its measured force.
    ...(pull === undefined
      ? {}
      : {
          rig: {
            coordinates: [{
              coordinate: { of: "stretch" },
              stiffness: MEASURE.over(pull, length),
            }],
          },
        }),
  });
  const options = checkEquipmentOptions(chosenBySize({
    family: "resistanceBand",
    axis: open.axis,
    zero: "closed",
    more: open.option,
    dimension: "loopOpening",
    unit: "m",
    size: opening,
    source: "The two runs of a flat band lie on each other or stand apart.",
  }), "kind", "loop", { loop: [], tube: ["handleLength", "handleDiameter", "diameter", "strap", "strapDiameter"] },
    { handleLength: input.handleLength, handleDiameter: input.handleDiameter, diameter: input.diameter,
      strap: input.strap, strapDiameter: input.strapDiameter });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(band, options) },
    joins: {},
    ...forwarded("drawn", band),
  });
}
