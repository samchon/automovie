import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import { nameCoordinate } from "../motion-measuring/nameCoordinate";
import type { IAskedRange } from "../statement-measuring/IAskedRange";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import type { IProvenMiss } from "./IProvenMiss";

/**
 * Prove that a wanted value of one coordinate, or of a sum of them, lies outside of all ranges.
 *
 * @param missed The missed rows of the statement.
 * @returns `null` where the ranges leave room for it.
 */
export function proveValue(
  { props, bodies }: IPoseProblem,
  { pose }: Pick<IPoseState, "pose">,
  missed: readonly IPoseRow[],
  { body, coordinates }: IAutoMovieResolvedCoordinateUse,
  { least, most }: Pick<IAskedRange, "least" | "most">,
): Omit<IProvenMiss, "statement"> | null {
  const own: IPoseProblem.IBody | undefined = bodies.find(
    (one) => one.body === body,
  );
  if (own === undefined) return null;
  const { rig, columns } = own;
  const row: IPoseRow | undefined = missed.find(
    ({ part }) => part === null || coordinates.length > 1 || part === nameCoordinate(rig, coordinates[0]!),
  );
  if (row === undefined) return null;
  const { values } = pose.bodies.find((one) => one.body === body)!;
  const sum = (side: "least" | "most"): number => coordinates.reduce((
    total: number,
    coordinate: number,
  ): number =>
    total + (columns[coordinate]! < 0 ? values[coordinate]! : rig.coordinates[coordinate]![side]), 0);
  const [over, under] = [sum("least") - most, least - sum("most")];
  const lacks: number = Math.max(over, under);
  if (lacks <= row.tolerance) return null;
  const { unit } = rig.coordinates[coordinates[0]!]!;
  const free: readonly number[] = [...coordinates].filter(
    (coordinate: number): boolean => columns[coordinate]! >= 0,
  );
  return {
    parts: [row.part],
    remains: { value: lacks, unit },
    reason: "The wanted value lies outside of the ranges of all coordinates that make it.",
    against: free.map(
      (coordinate: number): IAutoMovieStagingOpponentLimit => ({
        type: "limit",
        body: props.staging.bodies[body]!.id,
        part: nameCoordinate(rig, coordinate),
        field: "range",
        limit: {
          value: rig.coordinates[coordinate]![under > over ? "most" : "least"],
          unit,
        },
      }),
    ),
  };
}
