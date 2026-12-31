import type {
  IAutoMovieHeightRule,
  IAutoMovieVector3,
} from "@automovie/interface";

import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import type { prepareBorderGround } from "./prepareBorderGround";
import { refineBorderStations } from "./refineBorderStations";
import { terrainBorderStations } from "./terrainBorderStations";

/**
 * Compare the heights of two ground rules along their whole shared border `[start, end]`
 * (#8816).
 *
 * The difference of two affine rules is greatest at an end. Otherwise the border is read at
 * every feature of both rules and in the middle between two of them. With `grounds`, a stretch
 * is halved until each graded ground keeps to its line as closely as a mesh drawn from it,
 * so a difference that no place reads stays within what the two drawings leave unseen.
 */
export function sampleSeamAgreement(props: {
  readonly start: IAutoMovieVector3;
  readonly end: IAutoMovieVector3;
  readonly ruleA: IAutoMovieHeightRule;
  readonly ruleB: IAutoMovieHeightRule;
  readonly heightA: (x: number, z: number) => number;
  readonly heightB: (x: number, z: number) => number;
  readonly eps: number;
  /** The grounds of both rules, which bound the heights between the places that are read. */
  readonly grounds?: readonly [prepareBorderGround.IReader, prepareBorderGround.IReader];
  readonly onSample?: (point: IAutoMovieVector3) => void;
}): {
  readonly agrees: boolean;
  readonly maxHeightDiff: number;
  readonly worstPoint: IAutoMovieVector3;
  readonly samplesChecked: number;
} {
  const { start, end, ruleA, ruleB, heightA, heightB, eps, grounds, onSample } = props;
  const place = (t: number): prepareBorderGround.IPlace => ({
    x: start.x + (end.x - start.x) * t,
    z: start.z + (end.z - start.z) * t,
  });

  let maxHeightDiff: number = 0;
  let worstPoint: IAutoMovieVector3 = start;
  let samplesChecked: number = 0;
  const read = (t: number): void => {
    const { x, z } = place(t);
    const ha: number = heightA(x, z);
    const samplePoint: IAutoMovieVector3 = { x, y: ha, z };
    onSample?.(samplePoint);
    ++samplesChecked;
    const diff: number = Math.abs(ha - heightB(x, z));
    if (diff > maxHeightDiff) {
      maxHeightDiff = diff;
      worstPoint = samplePoint;
    }
  };

  const features: readonly number[] = terrainBorderStations(start, end, ruleA, ruleB);
  const bounded = grounds?.filter(({ tolerance }) => tolerance < Infinity) ?? [];
  const stations: readonly number[] = bounded.length
    ? refineBorderStations(
        features,
        (from, to) => {
          const [a, b] = [place(from), place(to)];
          return bounded.every(({ stray, tolerance }) => stray(a, b) <= tolerance);
        },
        eps / horizontalDistance(start, end),
      )
    : features;
  const affine: boolean = [ruleA, ruleB].every(({ kind }) => kind === "constant" || kind === "plane");
  for (const [i, t] of stations.entries()) {
    if (i && !affine) read((stations[i - 1]! + t) / 2);
    read(t);
  }

  return {
    agrees: maxHeightDiff <= eps,
    maxHeightDiff,
    worstPoint,
    samplesChecked,
  };
}
