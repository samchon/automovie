import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeShuttlecock } from "../../models/sport/ball/AutoMovieArchetypeShuttlecock";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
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
  const quillCircle: Measure = input.quillCircle ?? M.times(0.8, corkDiameter);
  const seatDepth: Measure = input.seatDepth ?? M.times(0.2, corkDiameter);
  const rootWidth: Measure = input.rootWidth ?? 0.0024;
  const vaneLength: Measure = input.vaneLength ?? 0.038;
  const vaneThickness: Measure = input.vaneThickness ?? 0.0007;
  const vaneTipWidth: Measure = input.vaneTipWidth ?? 0.011;
  const massKg: Measure = input.massKg ?? bandMiddle(SHUTTLECOCK_BANDS.mass!);
  const skirtMassKg: Measure = input.skirtMassKg ?? M.times(0.4, massKg);
  const corkMassKg: Measure = M.less(massKg, skirtMassKg);
  const colors = { ...RACQUET_COLORS.shuttlecock, ...input.colors };

  const corkRadius: Measure = M.times(0.5, corkDiameter);
  const quillRadius: Measure = M.times(0.5, quillCircle);
  const skirtRadius: Measure = M.times(0.5, skirtDiameter);
  const flareOut: Measure = M.less(skirtRadius, quillRadius);
  const featherRise: Measure = M.root(
    M.less(M.times(featherLength, featherLength), M.times(flareOut, flareOut)),
  );
  // Extension below cork top along feather line by seatDepth.
  const seatRun: Measure = M.times(seatDepth, M.over(featherLength, featherRise));
  const fullQuill: Measure = M.plus(featherLength, seatRun);
  const barbStart: Measure = M.less(fullQuill, vaneLength);

  // Unit vector components of the feather axis in the radial-vertical plane: (sinA, cosA).
  const sinA: Measure = M.over(flareOut, featherLength);
  const cosA: Measure = M.over(featherRise, featherLength);
  // Half-angle trig for tilting +Y outward toward +X by the flare angle: sin(a/2), cos(a/2).
  const halfCos: Measure = M.root(M.times(0.5, M.plus(1, cosA)));
  const halfSin: Measure = M.root(M.times(0.5, M.less(1, cosA)));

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

  const perFeatherKg: Measure = M.times(1 / (2 * FEATHERS), skirtMassKg);
  for (let i: number = 0; i < FEATHERS; i += 1) {
    const deg: number = (i * 360) / FEATHERS;
    const azC: Measure = M.cosine(deg);
    const azS: Measure = M.sine(deg);
    const rootR: Measure = M.less(quillRadius, M.times(seatRun, sinA));
    const rootY: Measure = M.less(corkHeight, seatDepth);
    // Quaternion = qY(deg) * qZ(-flare): aligns local +Y along the outward feather ray.
    const halfDeg: number = 0.5 * deg;
    const yC: Measure = M.cosine(halfDeg);
    const yS: Measure = M.sine(halfDeg);
    const turn: IStandingBodies.Turn = [
      M.times(yS, halfSin),
      M.times(yS, halfCos),
      M.times(-1, M.times(yC, halfSin)),
      M.times(yC, halfCos),
    ];
    const at: IStandingBodies.Point = [
      M.times(rootR, azC),
      rootY,
      M.times(-1, M.times(rootR, azS)),
    ];
    solids[`quill${i + 1}`] = {
      material: "composite",
      color: colors.quill,
      weight: { type: "measured", kg: perFeatherKg },
      shape: roundRod(fullQuill, M.times(0.5, rootWidth), M.times(0.5, vaneThickness)),
      at,
      turn,
    };
    const barbR: Measure = M.plus(rootR, M.times(barbStart, sinA));
    const barbY: Measure = M.plus(rootY, M.times(barbStart, cosA));
    solids[`vane${i + 1}`] = {
      material: "composite",
      color: colors.vane,
      weight: { type: "measured", kg: perFeatherKg },
      shape: {
        type: "box",
        width: vaneThickness,
        height: vaneLength,
        depth: M.times(0.5, M.plus(rootWidth, vaneTipWidth)),
      },
      origin: [0, M.times(-0.5, vaneLength), 0],
      at: [M.times(barbR, azC), barbY, M.times(-1, M.times(barbR, azS))],
      turn,
    };
  }

  return declareStandingBodies({
    base: "shuttlecock",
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
