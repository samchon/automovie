import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanArmScye, IAutoMovieHumanBodyCalibration, IAutoMovieHumanBranchEvent, IAutoMovieHumanBranchSplit, IAutoMovieHumanLimbRootStrip, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanHandSide } from "../../../generation/AutoMovieHumanHandSide";
import { AutoMovieHumanHandVector } from "../../../generation/AutoMovieHumanHandVector";
import { AutoMovieHumanLimbRootStrip } from "../../../generation/AutoMovieHumanLimbRootStrip";

import { STEP } from "./STEP";

export function of(
  calibration: IAutoMovieHumanBodyCalibration,
  side: "left" | "right",
): IAutoMovieHumanArmScye.IRing {
  const sign: 1 | -1 = side === "left" ? 1 : -1;
  const upper: IAutoMovieLoftChain | undefined = calibration.chains.find(
    (c: IAutoMovieLoftChain): boolean => c.name === "upper",
  );
  const event: IAutoMovieHumanBranchEvent | undefined =
    calibration.events.find(
      (e: IAutoMovieHumanBranchEvent): boolean =>
        e.parent === "upper" && e.direction === "down",
    );
  const split: IAutoMovieHumanBranchSplit | undefined = event?.splits.find(
    (s: IAutoMovieHumanBranchSplit): boolean => s.child === `arm.${side}`,
  );
  if (upper === undefined || split === undefined)
    throw new Error(`The shoulders hold no arc for arm.${side}`);
  // The hoisted ring reader below sees the chain the refusal established.
  const shoulders: IAutoMovieLoftChain = upper;

  const phases: number[] = split.arcs.flatMap(
    ([from, to]: [number, number]): number[] => {
      const span: number =
        to >= from ? to - from : to + AutoMovieHumanHandVector.TWO_PI - from;
      return Array.from(
        { length: SAMPLES },
        (_: unknown, i: number): number => from + (span * i) / SAMPLES,
      );
    },
  );
  const bottom: number = upper.layers[0]!.y;

  // The rings a run down from the bottom ring: a negative run reads the
  // chain above it, where it exists.
  const rows: Map<number, AutoMovieVector3Tuple[]> = new Map<
    number,
    AutoMovieVector3Tuple[]
  >();
  function row(run: number): AutoMovieVector3Tuple[] {
    let found: AutoMovieVector3Tuple[] | undefined = rows.get(run);
    if (found === undefined)
      rows.set(
        run,
        (found = AutoMovieEngineLoftChain.ring(
          shoulders,
          bottom - run,
          phases,
        ).map(
          (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
            AutoMovieHumanHandSide.sided(p, sign),
        )),
      );
    return found;
  }
  const jets: IAutoMovieHumanLimbRootStrip.IJet[] = phases.map(
    (_: number, i: number): IAutoMovieHumanLimbRootStrip.IJet =>
      AutoMovieHumanLimbRootStrip.edge(
        (run: number): AutoMovieVector3Tuple => row(run)[i]!,
        0,
        -STEP,
      ),
  );
  const ring: AutoMovieVector3Tuple[] = jets.map(
    (j: IAutoMovieHumanLimbRootStrip.IJet): AutoMovieVector3Tuple => j.point,
  );
  const centre: AutoMovieVector3Tuple = [
    AutoMovieHumanHandVector.mean(ring, 0),
    AutoMovieHumanHandVector.mean(ring, 1),
    AutoMovieHumanHandVector.mean(ring, 2),
  ];
  const radius: number =
    ring.reduce(
      (s: number, p: AutoMovieVector3Tuple): number =>
        s + Math.hypot(p[0] - centre[0], p[1] - centre[1], p[2] - centre[2]),
      0,
    ) / ring.length;

  return {
    centre,
    radius,
    outline: ring.map((p: AutoMovieVector3Tuple): [number, number] => [
      p[0],
      p[2],
    ]),
    points: ring,
    jets,
  };
}

/*
 * Samples of the arc.
 */
const SAMPLES: number = 128;
