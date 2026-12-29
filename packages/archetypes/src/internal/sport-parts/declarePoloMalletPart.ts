import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";
import { builtCount } from "../authored-measures/builtCount";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { flexingRod } from "../part-templates/flexingRod";
import { roundRod } from "../part-templates/roundRod";
import { turnedFrame } from "../part-templates/turnedFrame";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { woundGrip } from "../sport-implements/woundGrip";
import { dressOf } from "./dressOf";
import { facingAhead } from "./facingAhead";
import { roundGrip } from "./roundGrip";

type Measure = IStandingBodies.Measure;

/**
 * A cigar-shaped head across the foot of a cane, a wrapped grip at the top and a wrist sling
 * down the back of it.
 *
 * The mallet stands on the lower end of its head. The cane runs down to the head's axis, and
 * one that whips bends from there up, the head with its lowest link.
 */
export function declarePoloMalletPart(
  input: AutoMovieArchetypePoloMallet.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    length = 1.2192,
    headLength = 0.21,
    headDiameter = 0.045,
    headLean = 0,
    caneDiameter = 0.014,
    gripLength = 0.2,
    gripDiameter = 0.025,
    slingHeight = 0.12,
    slingDiameter = 0.008,
    massKg = 0.45,
    headKg = 0.2,
    whip,
  } = input;
  const colors = { ...SPORT_COLORS.poloMallet, ...input.colors };
  const radius: Measure = M.times(0.5, headDiameter);
  const straight: Measure = M.less(headLength, headDiameter);
  // The head's middle stands over its lower end by what the head leans.
  const lifted: Measure = M.times(M.times(0.5, straight), M.sine(headLean));
  const axis: Measure = M.plus(radius, lifted);
  const top: Measure = M.plus(length, lifted);
  const held: Measure = M.less(top, gripLength);
  const cane = {
    material: "wood",
    color: colors.cane,
    weight: { type: "allocated" },
  } as const;
  const grip: Measure = M.times(0.5, gripDiameter);
  const half: Measure = M.times(0.5, slingHeight);
  const behind: Measure = M.times(-0.5, M.plus(gripDiameter, slingDiameter));
  const head: Required<Pick<IStandingBodies.IBody, "solids" | "sites">> = {
    solids: {
      head: {
        material: "wood",
        color: colors.head,
        weight: { type: "measured", kg: headKg },
        shape: {
          type: "strut",
          radius,
          round: true,
          from: { part: null, offset: { y: M.times(-0.5, straight) } },
          to: { part: null, offset: { y: M.times(0.5, straight) } },
        },
        at: [0, axis, 0],
        turn: turnedFrame("z", M.less(headLean, 90)),
        drawing: dressOf(SPORT_DRESSES.poloMallet, "head"),
      },
    },
    sites: {
      head: {
        at: [0, axis, 0],
        turn: PART_FRAMES.Y_TO_NEG_Y,
        surface: { type: "point" },
      },
      face: {
        at: [0, axis, radius],
        turn: facingAhead(headLean),
        surface: { type: "rectangle", width: headLength, depth: headDiameter },
      },
    },
  };
  const links: number = whip === undefined ? 0 : builtCount(whip.links ?? 8, 1);
  const flex =
    whip === undefined || links === 0
      ? undefined
      : flexingRod({
          name: "whip",
          on: "mallet",
          foot: axis,
          top: M.plus(axis, whip.length),
          end: held,
          links,
          turn: whip.turn,
          radius: M.times(0.5, caneDiameter),
          matter: cane,
        });
  const handle: Required<Pick<IStandingBodies.IBody, "solids" | "sites">> = {
    solids: {
      shaft: flex?.held ?? {
        ...cane,
        shape: roundRod(M.less(held, axis), M.times(0.5, caneDiameter)),
        at: [0, axis, 0],
      },
      grip: {
        material: "rubber",
        color: colors.grip,
        weight: { type: "allocated" },
        shape: roundRod(gripLength, grip),
        at: [0, held, 0],
        drawing: woundGrip(12),
      },
      sling: {
        material: "fabric",
        color: colors.sling,
        weight: { type: "allocated" },
        // A square loop that hangs by one corner.
        shape: {
          type: "path",
          radius: M.times(0.5, slingDiameter),
          closed: true,
          points: [
            { x: 0, y: 0, z: 0 },
            { x: half, y: M.times(-1, half), z: 0 },
            { x: 0, y: M.times(-1, slingHeight), z: 0 },
            { x: M.times(-1, half), y: M.times(-1, half), z: 0 },
          ],
        },
        at: [0, top, behind],
      },
    },
    sites: {
      grip: roundGrip([0, M.less(top, M.times(0.5, gripLength)), 0], gripLength, grip),
      sling: roundGrip([0, M.less(top, half), behind], slingHeight, half),
    },
  };
  return declareStandingBodies({
    counts: {
      ...(whip === undefined ? {} : {
        links: { count: whip.links ?? 8, least: 1, reason: "The whip bends along its links." },
      }),
    },
    base: "mallet",
    bodies:
      flex === undefined || links === 1
        ? {
            mallet: {
              solids: { ...handle.solids, ...head.solids },
              sites: { ...handle.sites, ...head.sites },
            },
          }
        : {
            mallet: handle,
            ...flex.bodies,
            whipLink1: {
              solids: { ...flex.bodies["whipLink1"]!.solids, ...head.solids },
              sites: head.sites,
            },
          },
    ...(flex !== undefined ? { joints: flex.joints } : {}),
    totalKg: massKg,
  });
}
