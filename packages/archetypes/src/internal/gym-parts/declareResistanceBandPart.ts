import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeResistanceBand } from "../../models/gym/AutoMovieArchetypeResistanceBand";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { chosenBySize } from "../part-templates/chosenBySize";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { STRENGTH_COLORS } from "../strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../strength-equipment/STRENGTH_DRESSES";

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

  if (input.kind === "tube" || input.handleLength !== undefined) {
    const length: Measure = input.length ?? 1.2;
    const stretch: Measure = input.stretch ?? 1.5;
    const diameter: Measure = input.diameter ?? 0.012;
    const handleLength: Measure = input.handleLength ?? 0.13;
    const handleDiameter: Measure = input.handleDiameter ?? 0.032;
    const strap: Measure = input.strap ?? 0.09;
    const strapDiameter: Measure = input.strapDiameter ?? M.times(0.5, handleDiameter);
    const massKg: Measure = input.massKg ?? 0.35;

    const radius: Measure = M.times(0.5, diameter);
    const handleRadius: Measure = M.times(0.5, handleDiameter);
    const strapRadius: Measure = M.times(0.5, strapDiameter);
    const level: Measure = M.most(radius, handleRadius);
    const reach: Measure = M.plus(M.times(0.5, length), strap);
    const halfHandle: Measure = M.times(0.5, handleLength);

    const bodies: Record<string, IStandingBodies.IBody> = {
      center: {
        sites: {
          tread: {
            at: [0, M.plus(level, radius), 0],
            surface: { type: "rectangle", width: M.times(0.5, length), depth: diameter },
          },
        },
      },
    };
    const joints: Record<string, IStandingBodies.IJoint> = {};
    const webs: Record<string, IStandingBodies.IWeb> = {};
    const halves = [
      { name: "left", side: 1, aimTurn: PART_FRAMES.Y_TO_POS_Z, twistTurn: PART_FRAMES.Y_TO_POS_X },
      { name: "right", side: -1, aimTurn: PART_FRAMES.Y_TO_NEG_Z, twistTurn: PART_FRAMES.Y_TO_NEG_X },
    ] as const;

    for (const { name, side, aimTurn, twistTurn } of halves) {
      const hx: Measure = M.times(side, reach);
      const joinX: Measure = M.times(side, M.times(0.5, length));
      bodies[`${name}Swung`] = {};
      bodies[`${name}Aimed`] = {};
      bodies[`${name}Twisted`] = {};
      bodies[`${name}Handle`] = {
        solids: {
          handle: {
            material: "rubber",
            color: colors.handles,
            weight: { type: "allocated" },
            ...strutBetween(
              [hx, level, M.times(-1, halfHandle)],
              [hx, level, halfHandle],
              handleRadius,
            ),
            drawing: dress(`handle-${name}`),
          },
          strapMin: {
            material: "fabric",
            color: colors.handles,
            weight: { type: "allocated" },
            ...strutBetween(
              [joinX, level, 0],
              [hx, level, M.times(-1, halfHandle)],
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
        range: [-180, 180],
      };
      joints[`${name}Aim`] = {
        type: "hinge",
        parent: `${name}Swung`,
        child: `${name}Aimed`,
        at: [0, level, 0],
        turn: aimTurn,
        range: [-180, 180],
      };
      joints[`${name}Twist`] = {
        type: "hinge",
        parent: `${name}Aimed`,
        child: `${name}Twisted`,
        at: [0, level, 0],
        turn: twistTurn,
        range: [-180, 180],
      };
      joints[`${name}Stretch`] = {
        type: "slide",
        parent: `${name}Twisted`,
        child: `${name}Handle`,
        at: [hx, level, 0],
        turn: side === 1 ? PART_FRAMES.Y_TO_POS_X : PART_FRAMES.Y_TO_NEG_X,
        range: [0, stretch],
      };

      webs[`tube-${name}`] = {
        material: "rubber",
        color: colors.band,
        lines: [
          [
            { on: "center", at: [0, level, M.times(-1, radius)] },
            { on: `${name}Handle`, at: [joinX, level, M.times(-1, radius)] },
          ],
          [
            { on: "center", at: [0, level, radius] },
            { on: `${name}Handle`, at: [joinX, level, radius] },
          ],
        ],
      };
    }

    return declareStandingBodies({
      base: "center",
      bodies,
      joints,
      webs,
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

  const inside: Measure = M.times(0.5, opening);
  const outside: Measure = M.plus(inside, thickness);
  const run: Measure = M.plus(inside, M.times(0.5, thickness));
  const halfWidth: Measure = M.times(0.5, width);
  // A band whose two runs lie on each other has no eye at its bends.
  const open = { axis: "loop", option: "open" };

  const nearSites: Record<string, IStandingBodies.ISite> = {
    near: {
      at: [0, outside, 0],
      turn: PART_FRAMES.Y_TO_NEG_Z,
      surface: { type: "span", length: width, radius: outside },
    },
    tread: {
      at: [0, M.times(2, outside), 0],
      surface: { type: "rectangle", width, depth: M.times(2, outside) },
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

  const runWeb = (side: 1 | -1): IStandingBodies.IWeb => {
    const y: Measure = M.plus(outside, M.times(side, run));
    return {
      material: "rubber",
      color: colors.band,
      lines: [
        [
          { on: "nearBend", at: [M.times(-1, halfWidth), y, 0] },
          { on: "farBend", at: [M.times(-1, halfWidth), y, length] },
        ],
        [
          { on: "nearBend", at: [halfWidth, y, 0] },
          { on: "farBend", at: [halfWidth, y, length] },
        ],
      ],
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
                { y: M.times(-1, halfWidth), inner: inside, outer: outside },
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
                { y: M.times(-1, halfWidth), inner: inside, outer: outside },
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
        range: [-180, 180],
      },
      aim: {
        type: "hinge",
        parent: "swung",
        child: "aimed",
        at: [0, outside, 0],
        turn: PART_FRAMES.Y_TO_NEG_X,
        range: [-180, 180],
      },
      twist: {
        type: "hinge",
        parent: "aimed",
        child: "nearBend",
        at: [0, outside, 0],
        turn: PART_FRAMES.Y_TO_POS_Z,
        range: [-180, 180],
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
    webs: {
      runLower: runWeb(-1),
      runUpper: runWeb(1),
    },
    totalKg: massKg,
  });
  return passedOn(band, chosenBySize({
    family: "resistanceBand",
    axis: open.axis,
    zero: "closed",
    more: open.option,
    dimension: "loopOpening",
    unit: "m",
    size: opening,
    source: "The two runs of a flat band lie on each other or stand apart.",
  }));
}
