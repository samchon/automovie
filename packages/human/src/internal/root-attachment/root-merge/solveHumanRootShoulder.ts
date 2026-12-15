import { AutoMovieCoreViewChain } from "@automovie/core";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";
import type { HumanRootCast } from "./HumanRootCast";

/** The shoulder of one arc of one section, solved for where its middle stands. */
export function solveHumanRootShoulder(
  child: IAutoMovieHumanConicLoft.IFamily,
  { at, shoulders }: IAutoMovieHumanConicSection.IOffsetsResult,
  resolve: (fields: readonly number[]) => IAutoMovieHumanConicSection.IChain,
  values: number[][],
  knot: number,
  side: number,
  proud: number,
  frame: IAutoMovieLoftSectionFrame,
  cast: HumanRootCast,
): void {
  if (child.layout.anchors.length !== 4)
    throw new Error(
      "root merge: " + child.name + " has no single arc in a quarter",
    );
  const row: number = shoulders + side;
  const next: number = (side + 1) % 4;
  function angle(k: number): number {
    return Math.atan2(values[at[k]! + 1]![knot]!, values[at[k]!]![knot]!);
  }
  const from: number = angle(side);
  const span: number =
    (((angle(next) - from) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const phase: number = from + span / 2;
  const [x, y]: number[] = [Math.cos(phase), Math.sin(phase)];
  const skin: number | null = cast(frame.origin, [
    x! * frame.u[0] + y! * frame.v[0],
    x! * frame.u[1] + y! * frame.v[1],
    x! * frame.u[2] + y! * frame.v[2],
  ]);
  if (skin === null) return;
  // Earlier placements already changed this section. During bisection only
  // the shoulder under test changes, so read the other fields once.
  const fields: number[] = values.map((r: number[]): number => r[knot]!);
  function reach(rho: number): number {
    fields[row] = rho;
    return AutoMovieCoreViewChain.radius(
      AutoMovieCoreViewChain.of(resolve(fields).input),
      phase,
    );
  }
  // Bounds on the shoulder of a single quadrant arc.
  let [low, high]: [number, number] = [0.3, 0.62];
  for (let k: number = 0; k < 40; ++k) {
    const middle: number = (low + high) / 2;
    if (reach(middle) < skin + proud) low = middle;
    else high = middle;
  }
  values[row]![knot] = (low + high) / 2;
}
