import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/** Every body that a statement names, each once, in the order of its fields. */
export function namedBodies(
  { frames, bodies, coordinates, sets }: IAutoMovieResolvedStatement,
): Int32Array {
  return Int32Array.from(
    new Set([
      ...frames.flatMap(bodiesOf),
      ...bodies,
      ...coordinates.map((one) => one.body),
      ...sets.flatMap((set) => set.parts.map((part) => part.body)),
    ]),
  );
}

function bodiesOf(frame: IAutoMovieResolvedFrame): readonly number[] {
  if (frame.type === "derived")
    return [...frame.of.flatMap(bodiesOf), ...frame.bodies];
  return frame.body < 0 ? [] : [frame.body];
}
