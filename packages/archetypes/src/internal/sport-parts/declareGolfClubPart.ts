import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { roundRod } from "../part-templates/roundRod";
import { turnedFrame } from "../part-templates/turnedFrame";
import { GOLF_CLUB_BANDS } from "../sport-implements/GOLF_CLUB_BANDS";
import { GOLF_CLUB_HEADS } from "../sport-implements/GOLF_CLUB_HEADS";
import { GOLF_CLUB_REFERENCE } from "../sport-implements/GOLF_CLUB_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { declareGolfHeadPart } from "./declareGolfHeadPart";
import { dressOf } from "./dressOf";
import { roundGrip } from "./roundGrip";

type Measure = IStandingBodies.Measure;

/** What each club measures and its head weighs where its author says nothing, metres and kilograms. */
const STOCK = {
  driver: {
    headWidth: 0.11, headDepth: 0.1, headHeight: 0.06, massKg: 0.29, headKg: 0.2,
  },
  iron: {
    headWidth: 0.075, headDepth: 0.02, headHeight: 0.05, massKg: 0.4, headKg: 0.27,
  },
  putter: {
    headWidth: 0.1, headDepth: 0.025, headHeight: 0.03, massKg: 0.5, headKg: 0.35,
  },
} as const;

/**
 * A head with a hosel at its heel, and the shaft and the grip that rise from it along `+Y`.
 *
 * The sole turns about the heel by what the lie leaves of a right angle, so the club stands on
 * its toe and the heel over it.
 */
export function declareGolfClubPart(
  input: AutoMovieArchetypeGolfClub.IPartParams = {},
): IAutoMoviePartAssembly {
  const { kind = "driver" } = input;
  const reference = GOLF_CLUB_REFERENCE[kind];
  const {
    length = reference.length ?? publishedSize(GOLF_CLUB_BANDS[kind].length!),
    loft = reference.loft!,
    lie = reference.lie!,
    hoselDiameter = reference.hoselDiameter!,
    hoselLength = reference.hoselLength!,
    shaftDiameter = 0.013,
    gripLength = 0.2667,
    gripDiameter = 0.024,
    back = GOLF_CLUB_HEADS[kind].back,
    headWidth, headDepth, headHeight, massKg, headKg,
  } = { ...STOCK[kind], ...input };
  const colors = {
    ...SPORT_COLORS.golfClub, head: GOLF_CLUB_HEADS[kind].color, ...input.colors,
  };
  // The toe of a right-handed club points to `-X` when its face looks along `+Z`.
  const toe: 1 | -1 = input.hand === "left" ? 1 : -1;
  return declareDrawnPart<keyof typeof UNITS>({
    family: "golfClub", units: UNITS,
    laws: {
      heel: { type: "projection", length: "headWidth", angle: "lie", axis: "along" },
      faceDepth: { type: "incline", projection: "headHeight", angle: "loft", axis: "along" },
      setback: { type: "projection", length: "faceDepth", angle: "loft", axis: "across" },
    },
  }, {
    length, loft, lie, hoselDiameter, hoselLength, shaftDiameter, gripLength, gripDiameter,
    headWidth, headDepth, headHeight, massKg, headKg,
  }, (drawn) => buildClub(drawn, toe, back, colors));
}

const UNITS = {
  length: "m", loft: "degrees", lie: "degrees", hoselDiameter: "m", hoselLength: "m",
  shaftDiameter: "m", gripLength: "m", gripDiameter: "m", headWidth: "m", headDepth: "m",
  headHeight: "m", massKg: "kg", headKg: "kg", heel: "m", faceDepth: "m", setback: "m",
} as const;

function buildClub(
  {
    length, loft, lie, hoselDiameter, hoselLength, shaftDiameter, gripLength, gripDiameter,
    headWidth, headDepth, headHeight, massKg, headKg, heel, faceDepth, setback,
  }: Readonly<Record<keyof typeof UNITS, Measure>>,
  toe: 1 | -1,
  back: "upright" | "leaning",
  colors: Readonly<Record<"grip" | "shaft" | "head", string>>,
): IAutoMoviePartAssembly {
  const lean: Measure = MEASURE.less(90, lie);
  const neck: Measure = MEASURE.plus(headHeight, hoselLength);
  const held: Measure = MEASURE.less(length, gripLength);
  const grip: Measure = MEASURE.times(0.5, gripDiameter);
  const up = (height: Measure): IStandingBodies.Point => [0, MEASURE.plus(heel, height), 0];
  const steel = { material: "steel", color: colors.shaft, weight: { type: "allocated" } } as const;
  /** A run of the grip by shares of it, up from the end that the shaft goes into. */
  const taken = (middle: number, share: number): IStandingBodies.ISite =>
    roundGrip(up(MEASURE.plus(held, MEASURE.times(middle, gripLength))), MEASURE.times(share, gripLength), grip);
  const high = MEASURE.times(0.5, headHeight);
  const places = { head: { use: "head", name: "head" }, face: { use: "head", name: "face" } };
  return declareStandingBodies({
    base: "club",
    bodies: {
      club: {
        solids: {
          hosel: {
            ...steel,
            shape: roundRod(MEASURE.less(neck, high), MEASURE.times(0.5, hoselDiameter)),
            at: up(high),
            drawing: dressOf(SPORT_DRESSES.golfClub, "hosel"),
          },
          shaft: {
            ...steel,
            shape: roundRod(MEASURE.less(held, neck), MEASURE.times(0.5, shaftDiameter)),
            at: up(neck),
          },
          grip: {
            material: "rubber",
            color: colors.grip,
            weight: { type: "allocated" },
            shape: roundRod(gripLength, grip),
            at: up(held),
            drawing: dressOf(SPORT_DRESSES.golfClub, "grip"),
          },
        },
        sites: {
          grip: taken(0.5, 1),
          primaryGrip: taken(0.25, 0.5),
          supportGrip: taken(0.75, 0.5),
        },
      },
    },
    mounts: {
      head: {
        body: "club",
        at: up(0),
        turn: turnedFrame("z", MEASURE.times(-toe, lean)),
        part: declareGolfHeadPart({
          width: headWidth, depth: headDepth, height: headHeight,
          loft, back, toe, lean, faceDepth, setback, color: colors.head, massKg: headKg,
        }),
      },
    },
    exports: { sites: places, ports: places },
    totalKg: massKg,
  });
}
