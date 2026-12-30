import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { FIELD_HOCKEY_STICK_REFERENCE } from "../sport-implements/FIELD_HOCKEY_STICK_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";
import { facingAhead } from "./facingAhead";
import { roundGrip } from "./roundGrip";

type Measure = IStandingBodies.Measure;
type Section = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>[];

/**
 * A stick flat in front and rounded behind, whose head bends into a J: a quarter turn from
 * the heel to the ground and another up to the toe. The shaft narrows from the head to a round
 * grip that lies flush with the face.
 */
export function declareFieldHockeyStickPart(
  input: AutoMovieArchetypeFieldHockeyStick.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    length, head, width, depth, handleDiameter, gripLength,
    toeLength = 0.1,
    edge = M.times(0.5, depth),
    ridge = M.times(0.5, width),
    massKg = 0.5,
  } = { ...FIELD_HOCKEY_STICK_REFERENCE, ...input };
  const colors = { ...SPORT_COLORS.fieldHockeyStick, ...input.colors };
  const bend: Measure = M.times(0.5, toeLength);
  const inner: Measure = M.less(bend, width);
  /** How much narrower the back is than the face, on either side. */
  const fall: Measure = M.times(0.5, M.less(width, ridge));
  /** The middle of the bend, whose outer side runs up into the shaft's. */
  const middle: Measure = M.less(M.times(0.5, width), bend);
  const grip: Measure = M.times(0.5, handleDiameter);
  const foot: Measure = M.less(length, gripLength);
  const stick = {
    material: "composite",
    color: colors.stick,
    weight: { type: "allocated" },
  } as const;
  const quarter = (from: number): IStandingBodies.IWeighed => ({
    ...stick,
    shape: {
      type: "tube",
      stations: [
        { y: M.times(-1, depth), outer: M.less(bend, fall), inner: M.plus(inner, fall) },
        { y: M.times(-1, edge), outer: bend, inner },
        { y: 0, outer: bend, inner },
      ],
      arc: { from, to: M.plus(from, 90) },
    },
    at: [middle, bend, 0],
    turn: PART_FRAMES.Y_TO_POS_Z,
  });
  /** A level section with a flat face, straight edges and a back that narrows behind them. */
  const section = (
    y: Measure, across: Measure, deep: Measure, side: Measure, back: Measure,
  ): Section => [
    { x: M.times(-0.5, back), y, z: M.times(-1, deep) },
    { x: M.times(0.5, back), y, z: M.times(-1, deep) },
    { x: M.times(0.5, across), y, z: M.times(-1, side) },
    { x: M.times(0.5, across), y, z: 0 },
    { x: M.times(-0.5, across), y, z: 0 },
    { x: M.times(-0.5, across), y, z: M.times(-1, side) },
  ];
  const broad = (y: Measure): Section => section(y, width, depth, edge, ridge);
  return declareStandingBodies({
    base: "stick",
    bodies: {
      stick: {
        solids: {
          head: quarter(0),
          toe: quarter(90),
          heel: { ...stick, shape: { type: "loft", outer: [broad(bend), broad(head)] } },
          shaft: {
            ...stick,
            shape: {
              type: "loft",
              outer: [broad(head), section(foot, handleDiameter, handleDiameter, grip, grip)],
            },
          },
          handle: {
            ...stick,
            color: colors.grip,
            shape: roundRod(gripLength, grip),
            at: [0, foot, M.times(-1, grip)],
            drawing: dressOf(SPORT_DRESSES.fieldHockeyStick, "handle"),
          },
        },
        sites: {
          grip: roundGrip(
            [0, M.times(0.5, M.plus(length, head)), M.times(-1, grip)],
            M.less(length, head),
            grip,
            SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
          ),
          blade: {
            at: [middle, M.times(0.5, width), 0],
            // The toe points toward `-X`.
            turn: facingAhead(180),
            surface: { type: "rectangle", width: toeLength, depth: width },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
