import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { CRICKET_BAT_REFERENCE } from "../sport-implements/CRICKET_BAT_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";
import { facingAhead } from "./facingAhead";
import { roundGrip } from "./roundGrip";

type Measure = IStandingBodies.Measure;
type Section = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>[];

/**
 * A blade that stands on its toe, with a rounded face, a spine that swells down the back and
 * shoulders that draw in to a round handle. The face bows back between its toe and its
 * shoulders, which lie in line with the handle.
 */
export function declareCricketBatPart(
  input: AutoMovieArchetypeCricketBat.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    length, width, depth, edge, swell, toeDepth, shoulder, shoulderDepth, camber, bow,
    handleDiameter = 0.035,
    // The Laws' longest handle takes 52 percent of the bat's length.
    head = M.times(0.48, length),
    // Estimated: a narrow spine, and a face that is flat over its middle half.
    ridge = M.times(0.15, width),
    crown = M.times(0.5, width),
    massKg = 1.1,
  } = { ...CRICKET_BAT_REFERENCE, ...input };
  const colors = { ...SPORT_COLORS.cricketBat, ...input.colors };
  const grip: Measure = M.times(0.5, handleDiameter);
  const front: Measure = M.times(0.5, shoulderDepth);
  const drawIn: Measure = M.less(head, shoulder);
  const wood = { material: "wood", weight: { type: "allocated" } } as const;
  /**
   * A level section of the blade: a face that falls back a little from its flat middle, two
   * upright edges, and a back that rises from them to the spine.
   */
  const section = (y: Measure, face: Measure, across: Measure, deep: Measure): Section => {
    const part: Measure = M.over(across, width);
    const spine: Measure = M.times(M.times(0.5, ridge), part);
    const flat: Measure = M.times(M.times(0.5, crown), part);
    const half: Measure = M.times(0.5, across);
    const back: Measure = M.less(face, deep);
    const corner: Measure = M.less(face, M.times(camber, part));
    const behind: Measure = M.less(corner, M.times(edge, M.over(deep, depth)));
    return [
      { x: M.times(-1, spine), y, z: back },
      { x: spine, y, z: back },
      { x: half, y, z: behind },
      { x: half, y, z: corner },
      { x: flat, y, z: face },
      { x: M.times(-1, flat), y, z: face },
      { x: M.times(-1, half), y, z: corner },
      { x: M.times(-1, half), y, z: behind },
    ];
  };
  const middle: Measure = M.times(0.5, head);
  // The face runs straight from the toe to where it lies farthest back and on to the shoulders.
  const bowed: Measure = M.times(
    bow,
    M.least(M.over(middle, swell), M.over(M.less(drawIn, middle), M.less(drawIn, swell))),
  );
  return declareStandingBodies({
    base: "bat",
    bodies: {
      bat: {
        solids: {
          blade: {
            ...wood,
            color: colors.blade,
            shape: {
              type: "loft",
              outer: [
                section(0, front, width, toeDepth),
                section(swell, M.less(front, bow), width, depth),
                section(drawIn, front, width, shoulderDepth),
                section(head, grip, handleDiameter, handleDiameter),
              ],
            },
          },
          handle: {
            ...wood,
            color: colors.handle,
            shape: roundRod(M.less(length, head), grip),
            at: [0, head, 0],
            drawing: dressOf(SPORT_DRESSES.cricketBat, "handle"),
          },
        },
        sites: {
          grip: roundGrip(
            [0, M.times(0.5, M.plus(length, head)), 0],
            M.less(length, head),
            grip,
            SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
          ),
          blade: {
            at: [0, middle, M.less(front, bowed)],
            turn: facingAhead(0),
            surface: { type: "rectangle", width, depth: head },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
