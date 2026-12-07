import {
  AutoMovieEngineCurve,
  AutoMovieEngineMeshPath,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmF1Lines,
} from "@automovie/interface";

/** Use the original contour walks between the exact shared shoulder and wrist. */
export function humanArmF1LinesSleeve(
  shoulder: IAutoMovieHumanArmF1Lines.IFixedRing,
  rows: readonly IAutoMovieHumanArmF1Lines.IFixedRing[],
  wrist: IAutoMovieHumanArmF1Lines.IFixedRing,
): IAutoMovieHumanArmF1Lines.IFixedMesh {
  const positions: number[] = [];
  const indices: number[] = [];
  const identity: Map<AutoMovieVector3Tuple, number> = new Map();

  /**
   * Read each original perimeter against its own measured distal normal.
   */
  function orientation(ring: IAutoMovieHumanArmF1Lines.IFixedRing): number {
    return Math.sign(
      AutoMovieEngineSolidVector.dot(
        AutoMovieEngineMeshPath.newell(ring.points),
        ring.normal,
      ),
    );
  }
  const sign: number = -orientation(wrist);
  if (sign === 0)
    throw new Error("The measured F1 wrist has no physical orientation");

  // Tessellate in the reference's physical metre chart. Retain the exact
  // absolute millimetre controls for the shared shoulder and wrist indices.
  const walks: AutoMovieVector3Tuple[][] = [shoulder, ...rows, wrist].map(
    (ring: IAutoMovieHumanArmF1Lines.IFixedRing): AutoMovieVector3Tuple[] => {
      const points: AutoMovieVector3Tuple[] = ring.points.map(
        ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
          const point: AutoMovieVector3Tuple = [
            x * 0.001,
            y * 0.001,
            -z * 0.001,
          ];
          identity.set(point, positions.push(x, y, z) / 3 - 1);
          return point;
        },
      );
      return orientation(ring) === sign ? points : points.reverse();
    },
  );
  for (let i: number = 1; i < walks.length; ++i)
    AutoMovieEngineCurve.tessellateContourStrip64(
      walks[i - 1]!,
      walks[i]!,
      (
        a: AutoMovieVector3Tuple,
        b: AutoMovieVector3Tuple,
        c: AutoMovieVector3Tuple,
      ): void => {
        indices.push(identity.get(a)!, identity.get(b)!, identity.get(c)!);
      },
      (point: AutoMovieVector3Tuple): string => String(identity.get(point)),
      ({
        qualified,
        diagnostics,
      }: Parameters<
        NonNullable<Parameters<typeof AutoMovieEngineCurve.tessellateContourStrip64>[4]>
      >[0]): void => {
        if (!qualified)
          throw new Error(
            `F1 measured arm strip ${i} refused: ${diagnostics.join("; ")}`,
          );
      },
    );

  const last: number = positions.length / 3 - wrist.points.length;
  const direction: number = indices.findIndex(
    (a: number, i: number): boolean =>
      a === last && indices[i - (i % 3) + ((i + 1) % 3)] === last + 1,
  );
  if (direction < 0)
    for (let i: number = 0; i < indices.length; i += 3)
      [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
  return { positions, indices };
}
