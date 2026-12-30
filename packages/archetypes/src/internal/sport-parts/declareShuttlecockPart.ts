import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeShuttlecock } from "../../models/sport/ball/AutoMovieArchetypeShuttlecock";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { leaningFrame } from "../part-templates/leaningFrame";
import { repeatedRow } from "../part-templates/repeatedRow";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { RACQUET_COLORS } from "../racquet-geometry/RACQUET_COLORS";
import { RACQUET_DRESSES } from "../racquet-geometry/RACQUET_DRESSES";
import { SHUTTLECOCK_BANDS } from "../racquet-geometry/SHUTTLECOCK_BANDS";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/** BWF Law 2.2.1's count of feathers fixed in the shuttlecock's base. */
const FEATHERS: number = 16;

/**
 * A feathered badminton shuttlecock: rounded cork with its nose at the origin and sixteen
 * feathers opening upward into a hollow skirt along `+Y`.
 */
export function declareShuttlecockPart(
  input: AutoMovieArchetypeShuttlecock.IPartParams = {},
): IAutoMoviePartAssembly {
  const corkDiameter: Measure =
    input.corkDiameter ?? bandMiddle(SHUTTLECOCK_BANDS.corkDiameter!);
  const corkHeight: Measure = input.corkHeight ?? corkDiameter;
  const featherLength: Measure =
    input.featherLength ?? bandMiddle(SHUTTLECOCK_BANDS.featherLength!);
  const skirtDiameter: Measure =
    input.skirtDiameter ?? bandMiddle(SHUTTLECOCK_BANDS.skirtDiameter!);
  const quillCircle: Measure = input.quillCircle ?? scaled(0.8, corkDiameter);
  const seatDepth: Measure = input.seatDepth ?? scaled(0.2, corkDiameter);
  const rootWidth: Measure = input.rootWidth ?? 0.0024;
  const vaneLength: Measure = input.vaneLength ?? 0.038;
  const vaneThickness: Measure = input.vaneThickness ?? 0.0007;
  const vaneTipWidth: Measure = input.vaneTipWidth ?? 0.011;
  const massKg: Measure = input.massKg ?? bandMiddle(SHUTTLECOCK_BANDS.mass!);
  const skirtMassKg: Measure = input.skirtMassKg ?? scaled(0.4, massKg);
  const corkMassKg: Measure = difference(massKg, skirtMassKg);
  const colors = { ...RACQUET_COLORS.shuttlecock, ...input.colors };

  const corkRadius: Measure = scaled(0.5, corkDiameter);
  const quillRadius: Measure = scaled(0.5, quillCircle);
  const skirtRadius: Measure = scaled(0.5, skirtDiameter);
  const flareOut: Measure = difference(skirtRadius, quillRadius);
  const flare: Measure = { function: "asin", of: quotient(flareOut, featherLength) };
  const seatRun: Measure = { operator: "/", left: seatDepth, right: { function: "cos", of: flare } };
  const stick: Measure = sum(featherLength, seatRun);
  const weight = {
    type: "measured",
    kg: { operator: "/", left: skirtMassKg, right: scaled(2, FEATHERS) },
  } as const;

  // Both pieces meet at the feather tip. The mount is where the quill enters the cork.
  const feather: IAutoMoviePartAssembly = declareStandingBodies({
    base: "shaft",
    bodies: {
      shaft: {
        solids: {
          quill: {
            shape: roundRod(stick, scaled(0.5, rootWidth), scaled(0.5, vaneThickness)),
            origin: [0, seatRun, 0],
            material: "composite",
            color: colors.quill,
            weight,
          },
          vane: {
            shape: {
              type: "box",
              width: scaled(0.5, sum(rootWidth, vaneTipWidth)),
              height: vaneLength,
              depth: vaneThickness,
            },
            origin: [0, difference(scaled(0.5, vaneLength), featherLength), 0],
            material: "composite",
            color: colors.vane,
            weight,
          },
        },
      },
    },
  });
  const plume: IAutoMoviePartAssembly = declareStandingBodies({
    base: "seat",
    bodies: { seat: {} },
    mounts: {
      feather: {
        body: "seat",
        at: [0, 0, quillRadius],
        turn: leaningFrame(0, flare),
        part: feather,
      },
    },
  });

  const solids: Record<string, IStandingBodies.Solid> = {
    cork: {
      material: "cork",
      color: colors.cork,
      weight: { type: "measured", kg: corkMassKg },
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: corkRadius, round: { radius: corkRadius } },
          { y: corkHeight, outer: corkRadius },
        ],
      },
      drawing: dressOf(RACQUET_DRESSES.shuttlecock, "cork"),
    },
  };

  return declareStandingBodies({
    base: "shuttlecock",
    mounts: {
      skirt: {
        body: "shuttlecock",
        at: [0, corkHeight, 0],
        part: repeatedRow("plume", plume, { shape: { type: "circle" }, count: FEATHERS }, []),
      },
    },
    bodies: {
      shuttlecock: {
        solids,
        sites: {
          grip: {
            at: [0, corkRadius, 0],
            turn: PART_FRAMES.Y_TO_NEG_Y,
            surface: { type: "round", radius: corkRadius },
            holds: { turnY: { type: "open" } },
          },
          face: {
            at: [0, 0, 0],
            turn: PART_FRAMES.Y_TO_NEG_Y,
            surface: { type: "point" },
          },
        },
      },
    },
  });
}
