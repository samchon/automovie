import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { strutBetween } from "../part-templates/strutBetween";
import { HAMMER_THROW_BANDS } from "../sport-implements/HAMMER_THROW_BANDS";
import { HAMMER_THROW_REFERENCE } from "../sport-implements/HAMMER_THROW_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A metal head on the floor with its wire upright and a two-hand handle: a grip across the
 * top, held by a brace from either end to the loop at the wire's end.
 *
 * The length runs from the grip's inside to the head's far end. The wire is one straight
 * length of spring steel, so the hammer is one stiff thing.
 */
export function declareHammerThrowPart(
  input: AutoMovieArchetypeHammerThrow.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeHammerThrow.Kind = input.kind ?? "men";
  const {
    length,
    handleDepth,
    braceDiameter,
    mass,
  } = { ...HAMMER_THROW_REFERENCE[kind], ...input };
  // The rule asks for a wire of 3 mm; the handle is estimated.
  const { handleDiameter = 0.012, handleWidth = 0.11, wireDiameter = 0.003 } = input;
  const diameter: Measure =
    input.diameter ?? bandMiddle(HAMMER_THROW_BANDS[kind].diameter!);
  const colors = { ...SPORT_COLORS.hammerThrow, ...input.colors };
  const radius: Measure = MEASURE.times(0.5, diameter);
  const grip: Measure = MEASURE.times(0.5, handleDiameter);
  const loop: IStandingBodies.Point = [0, MEASURE.less(length, handleDepth), 0];
  /** One end of the grip, whose inside is the length's end. */
  const end = (side: 1 | -1): IStandingBodies.Point => [
    MEASURE.times(side, MEASURE.times(0.5, handleWidth)),
    MEASURE.plus(length, grip),
    0,
  ];
  const steel = {
    material: "steel",
    weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.steel },
  } as const;
  const brace = (side: 1 | -1): IStandingBodies.IWeighed => ({
    ...strutBetween(loop, end(side), MEASURE.times(0.5, braceDiameter)),
    ...steel,
    color: colors.handle,
  });
  return declareStandingBodies({
    base: "hammer",
    bodies: {
      hammer: {
        solids: {
          head: {
            shape: { type: "sphere", radius },
            at: [0, radius, 0],
            material: input.material ?? "iron",
            color: colors.head,
            weight: { type: "allocated" },
            drawing: input.drawing ?? dressOf(SPORT_DRESSES.hammerThrow, "head"),
          },
          wire: {
            ...strutBetween([0, diameter, 0], loop, MEASURE.times(0.5, wireDiameter)),
            ...steel,
            color: colors.wire,
          },
          leftBrace: brace(1),
          rightBrace: brace(-1),
          handle: {
            ...strutBetween(end(-1), end(1), grip),
            ...steel,
            color: colors.handle,
            drawing: dressOf(SPORT_DRESSES.hammerThrow, "handle"),
          },
        },
        sites: {
          grip: {
            at: [0, MEASURE.plus(length, grip), 0],
            surface: { type: "span", length: handleWidth, radius: grip },
            holds: { turnX: { type: "open" } },
          },
          head: {
            at: [0, radius, 0],
            turn: PART_FRAMES.Y_TO_NEG_Y,
            surface: { type: "point" },
          },
          tip: { turn: PART_FRAMES.Y_TO_NEG_Y, surface: { type: "point" } },
        },
      },
    },
    totalKg: input.massKg ?? mass,
  });
}
