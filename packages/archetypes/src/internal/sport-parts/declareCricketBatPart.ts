import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import { MEASURE } from "../authored-measures/MEASURE";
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
    head = MEASURE.times(0.48, length),
    // Estimated: a narrow spine, and a face that is flat over its middle half.
    ridge = MEASURE.times(0.15, width),
    crown = MEASURE.times(0.5, width),
    massKg = 1.1,
  } = { ...CRICKET_BAT_REFERENCE, ...input };
  const colors = { ...SPORT_COLORS.cricketBat, ...input.colors };
  const grip: Measure = MEASURE.times(0.5, handleDiameter);
  const front: Measure = MEASURE.times(0.5, shoulderDepth);
  const drawIn: Measure = MEASURE.less(head, shoulder);
  const wood = { material: "wood", weight: { type: "allocated" } } as const;
  /**
   * A level section of the blade: a face that falls back a little from its flat middle, two
   * upright edges, and a back that rises from them to the spine.
   */
  const section = (y: Measure, face: Measure, across: Measure, deep: Measure): Section => {
    const part: Measure = MEASURE.over(across, width);
    const spine: Measure = MEASURE.times(MEASURE.times(0.5, ridge), part);
    const flat: Measure = MEASURE.times(MEASURE.times(0.5, crown), part);
    const half: Measure = MEASURE.times(0.5, across);
    const back: Measure = MEASURE.less(face, deep);
    const corner: Measure = MEASURE.less(face, MEASURE.times(camber, part));
    const behind: Measure = MEASURE.less(corner, MEASURE.times(edge, MEASURE.over(deep, depth)));
    return [
      { x: MEASURE.times(-1, spine), y, z: back },
      { x: spine, y, z: back },
      { x: half, y, z: behind },
      { x: half, y, z: corner },
      { x: flat, y, z: face },
      { x: MEASURE.times(-1, flat), y, z: face },
      { x: MEASURE.times(-1, half), y, z: corner },
      { x: MEASURE.times(-1, half), y, z: behind },
    ];
  };
  const middle: Measure = MEASURE.times(0.5, head);
  // The face runs straight from the toe to where it lies farthest back and on to the shoulders.
  const bowed: Measure = MEASURE.times(
    bow,
    MEASURE.least(MEASURE.over(middle, swell), MEASURE.over(MEASURE.less(drawIn, middle), MEASURE.less(drawIn, swell))),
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
                section(swell, MEASURE.less(front, bow), width, depth),
                section(drawIn, front, width, shoulderDepth),
                section(head, grip, handleDiameter, handleDiameter),
              ],
            },
          },
          handle: {
            ...wood,
            color: colors.handle,
            shape: roundRod(MEASURE.less(length, head), grip),
            at: [0, head, 0],
            drawing: dressOf(SPORT_DRESSES.cricketBat, "handle"),
          },
        },
        sites: {
          grip: roundGrip(
            [0, MEASURE.times(0.5, MEASURE.plus(length, head)), 0],
            MEASURE.less(length, head),
            grip,
            SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
          ),
          blade: {
            at: [0, middle, MEASURE.less(front, bowed)],
            turn: facingAhead(0),
            surface: { type: "rectangle", width, depth: head },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
