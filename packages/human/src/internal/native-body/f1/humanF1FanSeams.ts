import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type { IAutoMovieHumanConicLoft, IAutoMovieHumanF1, IAutoMovieViewLoft } from "@automovie/interface";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanConicLoftCreate } from "../../conic/conic-loft/humanConicLoftCreate";
import { humanF1Assemble } from "./humanF1Assemble";
import { humanF1Valley } from "./humanF1Valley";


/**
 * The seams a limb's open end is split along between its knuckled digits
 * (`IAutoMovieConstructionSplit.outer`), from the little finger's or the
 * little toe's valley inward, each a pair of host phases on the end's ring
 * enclosing the one before; each seam's heading, toward the middle of the gap
 * between the two digits' facing skins
 * (`IAutoMovieConstructionSplit.IProfile.heading`); and the end's station,
 * outward normal and palm or sole normal. The study tools and `FamilyConicScan.ts webs` read it.
 *
 * The joints are the datums at the pose. The palm's normal is the vector
 * product of the wrist's lines to the index and the pinky finger's first
 * joints; the sole's is the foot's stored direction `leg.fan.up`, the floor's
 * normal reversed in the reference pose.
 *
 * @param which The limb.
 * @param placed The figure's families at a pose; absent, the reference pose.
 */
export function humanF1FanSeams(
  which: "arm" | "leg",
  placed: IAutoMovieHumanF1.IAssembly = humanF1Assemble(),
): {
  station: number;
  seams: [number, number][];
  headings: [number, number, number][];
  normal: number[];
  up: number[];
} {
  const at: (name: string) => number[] = placed.point;
  const family: IAutoMovieHumanConicLoft.IFamily = {
    ...(which === "arm" ? placed.body.hand : placed.body.leg),
    tips: undefined,
  };
  const station: number = family.knots.at(-1)!;
  function sub(a: number[], b: number[]): number[] {
    return [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
  }
  const [a, b]: number[][] = [
    sub(at("index1"), at("hand")),
    sub(at("pinky1"), at("hand")),
  ];
  const up: number[] =
    which === "arm"
      ? [
          a[1]! * b[2]! - a[2]! * b[1]!,
          a[2]! * b[0]! - a[0]! * b[2]!,
          a[0]! * b[1]! - a[1]! * b[0]!,
        ]
      : placed.direction("leg.fan.up");
  const rows: [number[], number[]][] = (
    which === "arm"
      ? ["pinky", "ring", "middle", "index"]
      : ["littletoe", "ringtoe", "middletoe", "indextoe", "bigtoe"]
  ).map((digit: string): [number[], number[]] => [
    at(digit + "1"),
    at(digit + "2"),
  ]);
  const seams: [number, number][] = [];
  for (let i: number = 0; i + 1 < rows.length; ++i) {
    const [p, q]: [number, number] = humanF1Valley(
      family,
      station,
      [rows[i]!, rows[i + 1]!],
      up,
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
  const frame = humanConicLoftAxis(family).at(station);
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
  const names: string[] =
    which === "arm"
      ? ["finger.pinky", "finger.ring", "finger.middle", "finger.index"]
      : ["toe.little", "toe.ring", "toe.middle", "toe.index", "toe.big"];
  const end: IAutoMovieViewLoft.IResult = humanConicLoftCreate(
    family,
    family.knots,
  );
  if (end.chain === null)
    throw new Error("fanSeams: the " + which + " does not loft");
  const firstRings: number[][][] = names.map((name: string): number[][] => {
    const digit: IAutoMovieHumanConicLoft.IFamily = placed.digits.find(
      (d: IAutoMovieHumanF1.IDigit): boolean => d.family.name === name,
    )!.family;
    const loft: IAutoMovieViewLoft.IResult = humanConicLoftCreate(
      { ...digit, tips: [null, digit.tips?.[1] ?? null] },
      digit.knots,
    );
    if (loft.chain === null)
      throw new Error("fanSeams: " + name + " does not loft");
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> =
      loft.chain;
    const knotAt: (t: number) => number[] = AutoMovieEngineLoftPoint.sampler(
      chain,
      digit.knots[0]!,
    );
    return Array.from({ length: 256 }, (_: unknown, k: number): number[] =>
      knotAt((2 * Math.PI * k) / 256),
    );
  });
  function centre(ring: number[][]): number[] {
    return [0, 1, 2].map(
      (c: number): number =>
        ring.reduce((sum: number, p: number[]): number => sum + p[c]!, 0) /
        ring.length,
    );
  }
  const headings: [number, number, number][] = seams.map(
    ([phase]: [number, number], i: number): [number, number, number] => {
      const [one, two]: number[][][] = [firstRings[i]!, firstRings[i + 1]!];
      const toward: number[] = sub(centre(two), centre(one));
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
        AutoMovieEngineLoftPoint.point(end.chain!, station, phase),
      );
      const l: number = Math.hypot(d[0]!, d[1]!, d[2]!);
      return [
        Math.round((d[0]! / l) * 1e4) / 1e4,
        Math.round((d[1]! / l) * 1e4) / 1e4,
        Math.round((d[2]! / l) * 1e4) / 1e4,
      ];
    },
  );
  return { station, seams, headings, normal, up };
}
