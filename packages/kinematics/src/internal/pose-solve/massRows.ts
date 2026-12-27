import type {
  IAutoMovieStagingOpponentLimit,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { IMovedFrame } from "../statement-measuring/IMovedFrame";
import { moveFrameColumns } from "../statement-measuring/moveFrameColumns";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import { poseRow } from "./poseRow";

/**
 * The rows that bring each common mass to its place.
 *
 * Without edges each stated direction of the centre is wanted at the stated rank. With edges
 * only they and the height are, and where the mass is between them counts after every wish, so
 * a wish may use all of the ground that bears it.
 *
 * The bodies of a place are the whole group that its contacts bear. Another one that holds on
 * to it stands on its own contacts, so no relation adds a body here.
 */
export function massRows(
  { props, ground, masses, freedoms }: IPoseProblem,
  { placing, ...swept }: IMeasuringScene,
  findings: StagedFinding[],
): readonly IMassRow[] {
  const scene: IMeasuringScene = {
    ...swept,
    placing: { ...placing, relations: [] },
  };
  const tolerance: number = props.staging.staging.tolerance.distance;
  const found: IMassRow[] = [];
  for (
    const [index, { bodies, centre, velocity, edges, rank }] of
    props.masses.entries()
  ) {
    const ask = ground.asks.get(masses[index]!)![0]!;
    if (ask.type !== "hold") continue;
    const moved: IMovedFrame | null = takeStaged(
      moveFrameColumns(scene, ask.a),
      findings,
    );
    if (moved === null) continue;
    const { at, columns } = moved;
    const drifts: boolean = moved.drifts && velocity !== null;
    const count: number = scene.width + 1;
    const along = (
      { x, y, z }: IAutoMovieVector3,
    ): { readonly value: number; readonly change: Float64Array } => ({
      value: x * at.position.x + y * at.position.y + z * at.position.z,
      change: Float64Array.from({ length: count }, (
        _: unknown,
        column: number,
      ): number =>
        x * columns[column]! + y * columns[count + column]! + z * columns[2 * count + column]!),
    });
    // No statement names a common mass, so its first body stands for it in a report.
    const { id, rig } = props.staging.bodies[bodies[0]!]!;
    const add = (
      part: string,
      own: number | null,
      direction: IAutoMovieVector3,
      least: number,
      most: number,
      rate: number,
    ): void => {
      const limit: IAutoMovieStagingOpponentLimit = {
        type: "limit",
        body: id,
        part: rig.links[0]!.id,
        field: "mass",
        limit: { value: most, unit: "m" },
      };
      found.push({
        rank: own,
        row: poseRow(
          freedoms,
          {
            part,
            pair: -1,
            unit: "m",
            tolerance,
            drifts,
            ...along(direction),
            asked: { least, most, leastRate: rate, mostRate: rate },
          },
          { statement: -1, limit },
        ),
      });
    };
    const directions: readonly (readonly [string, IAutoMovieVector3, number])[] = [
      ["x", { x: 1, y: 0, z: 0 }, velocity?.x ?? 0],
      ["y", { x: 0, y: 1, z: 0 }, velocity?.y ?? 0],
      ["z", { x: 0, y: 0, z: 1 }, velocity?.z ?? 0],
    ];
    for (const { normal, most } of edges)
      add("edge", rank, normal, -Infinity, most, 0);
    directions.forEach(([part, direction, rate], axis: number): void => {
      const wanted: number | null = centre[axis]!;
      if (wanted !== null)
        add(part, edges.length > 0 && axis !== 1 ? null : rank, direction, wanted, wanted, rate);
    });
  }
  return found;
}

/** One row with the stated rank at which it counts, or `null` for the way inside of edges. */
interface IMassRow {
  readonly rank: number | null;
  readonly row: IPoseRow;
}
