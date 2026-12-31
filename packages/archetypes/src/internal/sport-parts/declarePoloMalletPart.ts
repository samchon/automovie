import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { passedOn } from "../part-templates/mechanism/passedOn";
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
  const radius: Measure = MEASURE.times(0.5, headDiameter);
  const straight: Measure = MEASURE.less(headLength, headDiameter);
  // The head's middle stands over its lower end by what the head leans.
  const lifted: Measure = { dimension: "lift" };
  const axis: Measure = MEASURE.plus(radius, lifted);
  const top: Measure = MEASURE.plus(length, lifted);
  const held: Measure = MEASURE.less(top, gripLength);
  const cane = {
    material: "wood",
    color: colors.cane,
    weight: { type: "allocated" },
  } as const;
  const grip: Measure = MEASURE.times(0.5, gripDiameter);
  const half: Measure = MEASURE.times(0.5, slingHeight);
  const behind: Measure = MEASURE.times(-0.5, MEASURE.plus(gripDiameter, slingDiameter));
  const head: IStandingBodies.Solid = {
    material: "wood",
    color: colors.head,
    weight: { type: "measured", kg: headKg },
    shape: {
      type: "strut",
      radius,
      round: true,
      from: { part: null, offset: { y: MEASURE.times(-0.5, straight) } },
      to: { part: null, offset: { y: MEASURE.times(0.5, straight) } },
    },
    at: [0, axis, 0],
    turn: turnedFrame("z", MEASURE.less(headLean, 90)),
    drawing: dressOf(SPORT_DRESSES.poloMallet, "head"),
  };
  const shaftSites: Record<string, IStandingBodies.ISolidSite> = {
    head: {
      at: [0, 0, 0],
      turn: PART_FRAMES.Y_TO_NEG_Y,
      surface: { type: "point" },
    },
    face: {
      at: [0, 0, radius],
      turn: facingAhead(headLean),
      surface: { type: "rectangle", width: headLength, depth: headDiameter },
    },
  };
  const handle: Required<Pick<IStandingBodies.IBody, "solids" | "sites">> = {
    solids: {
      head,
      shaft: {
        sites: shaftSites,
        ...cane,
        shape: roundRod(MEASURE.less(held, axis), MEASURE.times(0.5, caneDiameter)),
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
          radius: MEASURE.times(0.5, slingDiameter),
          closed: true,
          points: [
            { x: 0, y: 0, z: 0 },
            { x: half, y: MEASURE.times(-1, half), z: 0 },
            { x: 0, y: MEASURE.times(-1, slingHeight), z: 0 },
            { x: MEASURE.times(-1, half), y: MEASURE.times(-1, half), z: 0 },
          ],
        },
        at: [0, top, behind],
      },
    },
    sites: {
      grip: roundGrip([0, MEASURE.less(top, MEASURE.times(0.5, gripLength)), 0], gripLength, grip),
      sling: roundGrip([0, MEASURE.less(top, half), behind], slingHeight, half),
    },
  };
  const mallet = declareStandingBodies({
    base: "mallet",
    bodies: { mallet: handle },
    totalKg: massKg,
  });
  const count = {
    name: "links", value: whip?.links ?? 8, least: 1,
    reason: "A flexible cane has at least one link.",
  };
  const caneAndHead: IAutoMoviePartAssembly = whip === undefined ? mallet : {
    ...mallet,
    groups: [{
      index: "link",
      count,
      atSecond: {
        bends: [{
          form: "free",
          part: "mallet/shaft",
          bend: {
            id: "whip",
            held: "last",
            about: { x: 1, y: 0, z: 0 },
            length: whip.length,
            turn: whip.turn,
            links: whip.links ?? 8,
            longest: whip.length,
            turnPerLink: true,
            halvings: 3,
            carries: ["mallet/head"],
          },
        }],
      },
    }],
  };
  return passedOn(caneAndHead, {
    bindings: { halfHead: MEASURE.times(0.5, straight), headLean },
    draw: {
      family: "poloMallet",
      units: { halfHead: "m", headLean: "degrees", lift: "m" },
      laws: { lift: { type: "projection", length: "halfHead", angle: "headLean", axis: "across" } },
    },
  });
}
