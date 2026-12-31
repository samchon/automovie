import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBench } from "../../../../templates/gym/AutoMovieArchetypeBench";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { BENCH_BANDS } from "../load-models/BENCH_BANDS";
import { LOAD_COLORS } from "../load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../load-models/LOAD_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { frontEdgeSeat } from "../part-templates/frontEdgeSeat";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { sideEdge } from "./sideEdge";

type Measure = IStandingBodies.Measure;

/** One padded top along `Z` on four round legs, its footprint's middle over the origin. */
export function declareFlatBenchPart(
  input: AutoMovieArchetypeBench.IFlatPartParams,
): IAutoMoviePartAssembly {
  const {
    length = 1.25,
    width = publishedSize(BENCH_BANDS.flat.width!),
    height = publishedSize(BENCH_BANDS.flat.height!),
    pad = 0.05,
    leg = 0.03,
    inset = 0.15,
    seat = 0.3,
    massKg = 30,
    padMaterial = "leather",
    frameMaterial = "steel",
    squeeze,
  } = input;
  const colors = { ...LOAD_COLORS.bench, ...input.colors };
  const under: Measure = MEASURE.less(height, pad);
  const front: Measure = MEASURE.times(0.5, length);
  const corner = (
    name: string,
    x: 1 | -1,
    z: 1 | -1,
  ): Record<string, IStandingBodies.IShared> => ({
    [`${name}Leg`]: {
      shape: roundRod(under, leg),
      at: [
        MEASURE.times(x, MEASURE.less(MEASURE.times(0.5, width), leg)),
        0,
        MEASURE.times(z, MEASURE.less(front, inset)),
      ],
      material: frameMaterial,
      color: colors.metal,
      // An estimate: the steel weighs twice the pad with its board.
      share: 0.5,
      drawing: dressOf(LOAD_DRESSES.bench, `leg-${name}`),
    },
  });
  return declareStandingBodies({
    base: "bench",
    bodies: {
      bench: {
        solids: {
          pad: {
            shape: { type: "box", width, height: pad, depth: length },
            at: [0, MEASURE.less(height, MEASURE.times(0.5, pad)), 0],
            material: padMaterial,
            color: colors.pads,
            share: 1,
            drawing: dressOf(LOAD_DRESSES.bench, "pad"),
            ...(squeeze === undefined ? {} : { yields: squeeze }),
          },
          ...corner("leftFront", 1, 1),
          ...corner("rightFront", -1, 1),
          ...corner("leftRear", 1, -1),
          ...corner("rightRear", -1, -1),
        },
        sites: {
          top: {
            at: [0, height, 0],
            surface: { type: "rectangle", width, depth: length },
          },
          seat: frontEdgeSeat([0, height, front], width, seat),
          edge: sideEdge([MEASURE.times(0.5, width), height, 0], length),
        },
      },
    },
    totalKg: massKg,
  });
}
