import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmF1Lines,
  IAutoMovieHumanHandPalm,
  IAutoMovieViewAxis,
} from "@automovie/interface";

/** Read the actual open capture edge and verify every directed mesh edge. */
export function humanHandPalmOpenTerminal(
  clay: IAutoMovieHumanArmF1Lines.IFixedMesh,
  frame: ReturnType<IAutoMovieViewAxis.IAxis["at"]>,
): IAutoMovieHumanHandPalm.IOpenTerminalResult {
  // CaptureSpecs.loft samples the open terminal layer at 72 phases.
  const count: number = 72;
  const base: number = clay.positions.length / 3 - count;
  const normal: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    frame.v as AutoMovieVector3Tuple,
    frame.u as AutoMovieVector3Tuple,
  );
  const origin: AutoMovieVector3Tuple = frame.origin as AutoMovieVector3Tuple;
  const boundary: AutoMovieVector3Tuple[] = Array.from(
    { length: count },
    (_: unknown, i: number): AutoMovieVector3Tuple => {
      const k: number = (base + i) * 3;
      return [
        clay.positions[k]!,
        clay.positions[k + 1]!,
        clay.positions[k + 2]!,
      ];
    },
  );
  if (
    boundary.some(
      (p: AutoMovieVector3Tuple): boolean =>
        Math.abs(
          AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, origin), normal),
        ) > 1e-6,
    )
  )
    throw new Error(
      "the actual terminal vertices do not lie in their archived plane",
    );
  const edges: Set<number> = new Set();
  for (let i: number = 0; i < clay.indices.length; i += 3)
    for (let k: number = 0; k < 3; ++k) {
      const a: number = clay.indices[i + k]! - base;
      const b: number = clay.indices[i + ((k + 1) % 3)]! - base;
      if (a < 0 || b < 0) continue;
      if ((a + 1) % count !== b || edges.has(a))
        throw new Error(
          "the archived terminal is not one open directed mesh ring",
        );
      edges.add(a);
    }
  if (edges.size !== count)
    throw new Error(
      `the captured mesh has only ${edges.size}/${count} open terminal edges`,
    );
  return { base, boundary };
}
