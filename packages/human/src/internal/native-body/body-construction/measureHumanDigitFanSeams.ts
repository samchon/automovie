import { AutoMovieGeometryLoftPoint } from "@automovie/geometry";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewLoft,
} from "@automovie/interface";

import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { humanPalmFanNormal } from "../../limbs/digit-roots/humanPalmFanNormal";
import { orderHumanDigitFan } from "../../limbs/digit-roots/orderHumanDigitFan";
import { humanCalibratedSection } from "../../result/humanCalibratedSection";
import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import type { placeHumanAssembly } from "../placement/placeHumanAssembly";
import type { IHumanDigitFanSampling } from "./IHumanDigitFanSampling";
import { findHumanDigitValley } from "./findHumanDigitValley";

/** Nest the web chords on one shared limb section and orient them toward the skin gaps. */
export function measureHumanDigitFanSeams(
  which: "arm" | "leg",
  placed: ReturnType<typeof placeHumanAssembly>,
  digitRoots: IHumanBodyConstructionParams["digitRoots"],
  sampling: IHumanDigitFanSampling,
): {
  station: number;
  seams: [number, number][];
  headings: [number, number, number][];
  normal: number[];
  up: number[];
} {
  const fan: IAutoMovieHumanConicLoft.IFamily[] = orderHumanDigitFan(
    placed.digits,
    which,
    digitRoots,
  );
  const family: IAutoMovieHumanConicLoft.IFamily = {
    ...(which === "arm" ? placed.body.hand : placed.body.leg),
    tips: undefined,
  };
  const station: number = family.knots.at(-1)!;
  function sub(a: number[], b: number[]): number[] {
    return [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
  }
  const up: number[] =
    which === "arm"
      ? humanPalmFanNormal(fan, placed.point("hand"))
      : placed.direction("leg.fan.up");
  const rows: [number[], number[]][] = fan.reverse().map(
    (digit: IAutoMovieHumanConicLoft.IFamily): [number[], number[]] => [
      digit.centres[0]!,
      digit.centres[1]!,
    ],
  );
  const end: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
    family,
    family.knots,
  );
  if (end.chain === null)
    throw new Error("fanSeams: the " + which + " does not loft");
  const stationAt: (phase: number) => number[] = humanCalibratedSection(
    AutoMovieGeometryLoftPoint.sampler(end.chain, station),
  );
  const seams: [number, number][] = [];
  for (let i: number = 0; i + 1 < rows.length; ++i) {
    const [p, q]: [number, number] = findHumanDigitValley(
      stationAt,
      [rows[i]!, rows[i + 1]!],
      up,
      sampling,
    );
    if (seams.length === 0) {
      seams.push([p, q]);
      continue;
    }
    // Of the three readings of the same two crossings, the one that encloses the seam before.
    const [ia, ib]: [number, number] = seams.at(-1)!;
    const enclosing: [number, number] | undefined = (
      [
        [p, q],
        [q, p + 2 * Math.PI],
        [q - 2 * Math.PI, p],
      ] as [number, number][]
    ).find(
      ([x, y]: [number, number]): boolean =>
        x < ia && y > ib && y < x + 2 * Math.PI,
    );
    if (enclosing === undefined)
      throw new Error(
        "fanSeams: the valleys of the " + which + " do not nest",
      );
    seams.push(enclosing);
  }
  const frame = AutoMovieHumanConicLoft.axis(family).at(station);
  const normal: number[] = [
    frame.v[1] * frame.u[2] - frame.v[2] * frame.u[1],
    frame.v[2] * frame.u[0] - frame.v[0] * frame.u[2],
    frame.v[0] * frame.u[1] - frame.v[1] * frame.u[0],
  ];
  // Each seam's plane holds its chord and the middle of the gap between the two digits' skins where they face each other, on each
  // digit's first section: the point of that ring farthest toward the other ring's centre. Held to the digits' mean direction instead
  // (the line from their first joints' midpoint to their second joints'), the plane between the index and the big toe stood midway
  // between their axes, 12.3 mm from each, but the big toe is the wider: its skin crossed the plane by 1.1 to 1.5 mm from 8 to 18 mm
  // along the seam, and the web scan's rays there ran on inside the big toe (31 to 47 mm) and were left out. The gap's middle stands
  // 3.1 mm toward the index toe there, and within 0.7 mm of the mean-direction plane at every other seam.
  const firstRings: number[][][] = fan.map((
    digit: IAutoMovieHumanConicLoft.IFamily,
  ): number[][] => {
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      { ...digit, tips: [null, digit.tips?.[1] ?? null] },
      digit.knots,
    );
    if (loft.chain === null)
      throw new Error("fanSeams: " + digit.name + " does not loft");
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> =
      loft.chain;
    const knotAt: (t: number) => number[] = humanCalibratedSection(AutoMovieGeometryLoftPoint.sampler(
      chain,
      digit.knots[0]!,
    ));
    return Array.from({ length: sampling.headingPhases }, (
      _: unknown,
      k: number,
    ): number[] =>
      knotAt((2 * Math.PI * k) / sampling.headingPhases),
    );
  });
  function centre(ring: number[][]): number[] {
    return [0, 1, 2].map(
      (c: number): number =>
        ring.reduce((sum: number, p: number[]): number => sum + p[c]!, 0) /
        ring.length,
    );
  }
  const centres: number[][] = firstRings.map(centre);
  const headings: [number, number, number][] = seams.map(
    ([phase]: [number, number], i: number): [number, number, number] => {
      const [one, two]: number[][][] = [firstRings[i]!, firstRings[i + 1]!];
      const toward: number[] = sub(centres[i + 1]!, centres[i]!);
      function reach(p: number[]): number {
        return p[0]! * toward[0]! + p[1]! * toward[1]! + p[2]! * toward[2]!;
      }
      const near: number[] = one.reduce(
        (best: number[], p: number[]): number[] =>
          reach(p) > reach(best) ? p : best,
      );
      const far: number[] = two.reduce(
        (best: number[], p: number[]): number[] =>
          reach(p) < reach(best) ? p : best,
      );
      const d: number[] = sub(
        [0, 1, 2].map((c: number): number => (near[c]! + far[c]!) / 2),
        stationAt(phase),
      );
      const l: number = Math.hypot(d[0]!, d[1]!, d[2]!);
      return [
        Math.round((d[0]! / l) * sampling.headingScale) / sampling.headingScale,
        Math.round((d[1]! / l) * sampling.headingScale) / sampling.headingScale,
        Math.round((d[2]! / l) * sampling.headingScale) / sampling.headingScale,
      ];
    },
  );
  return { station, seams, headings, normal, up };
}
