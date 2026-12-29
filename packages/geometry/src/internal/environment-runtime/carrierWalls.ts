import type {
  IAutoMovieEnvironmentCarrierCasing,
  IAutoMovieVector2,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { ICarrierHole } from "./ICarrierHole";

/**
 * Divide the walls round a way into runs of one rectangle each, leaving out the
 * doorways.
 *
 * @param inner The faces of the walls toward the cars, across the way.
 * @param holes The doorways of each side.
 */
export function carrierWalls(
  { wall, open = [] }: IAutoMovieEnvironmentCarrierCasing, inner: Pick<IAutoMovieWorldBounds, "min" | "max">,
  holes: ReadonlyMap<string, readonly ICarrierHole[]>, start: number, end: number,
): { readonly outline: IAutoMovieVector2[]; readonly from: number; readonly to: number }[] {
  const runs: { outline: IAutoMovieVector2[]; from: number; to: number }[] = [];
  // Match the axial tolerance used to admit a doorway at the end of the way.
  const axial = weldDistance(end - start);
  const shut = (side: Side): boolean => !open.includes(side);
  for (const side of ["-x", "+x", "-y", "+y"] as const) {
    if (!shut(side)) continue;
    const across: "x" | "y" = side.endsWith("x") ? "y" : "x";
    const out: "x" | "y" = across === "x" ? "y" : "x";
    // The walls beside x reach round the corners, and those beside y stand between them.
    const corner = (one: Side): number => across === "y" && shut(one)
      ? wall
      : 0;
    const first: number = inner.min[across] - corner("-y");
    const last: number = inner.max[across] + corner("+y");
    const near: number = side.startsWith("-")
      ? inner.min[out] - wall
      : inner.max[out];
    const doorways: readonly ICarrierHole[] = holes.get(side) ?? [];
    const reach: number = Math.max(
      Math.abs(first),
      Math.abs(last),
      Math.abs(near),
      Math.abs(near + wall),
      1,
    );
    const tol: number = weldDistance(reach);
    const sorted: number[] = [
      first,
      last,
      ...doorways.flatMap(({ low, high }) => [low, high]),
    ]
      .filter((cut) => cut >= first - tol && cut <= last + tol)
      .map((cut) =>
        Math.abs(cut - first) <= tol
          ? first
          : Math.abs(cut - last) <= tol
            ? last
            : cut,
      )
      .sort((a, b) => a - b);
    const cuts: number[] = [];
    for (const cut of sorted) {
      if (cuts.length === 0) {
        cuts.push(cut);
        continue;
      }
      const prev: number = cuts[cuts.length - 1]!;
      if (cut - prev <= tol) {
        if (cut === last) cuts[cuts.length - 1] = last;
        continue;
      }
      cuts.push(cut);
    }
    for (const [i, high] of cuts.slice(1).entries()) {
      const low: number = cuts[i]!;
      let from: number = start;
      const run = (to: number): void => {
        if (to - from <= axial) return;
        const [a, b] = [near, near + wall];
        const corners: readonly (readonly [number, number])[] = [
          [a, low],
          [b, low],
          [b, high],
          [a, high],
        ];
        runs.push({
          outline: corners.map(([x, y]) =>
            out === "x" ? { x, y } : { x: y, y: x },
          ),
          from,
          to,
        });
      };
      for (
        const hole of
        doorways.filter((one) => one.low <= low + tol && one.high >= high - tol).sort(
          (a, b) => a.from - b.from,
        )
      ) {
        run(Math.min(end, hole.from));
        from = Math.max(from, hole.to);
      }
      run(end);
    }
  }
  return runs;
}

type Side = "-x" | "+x" | "-y" | "+y";
