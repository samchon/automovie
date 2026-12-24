import type { IAutoMovieResolvedCoordinate, IAutoMovieResolvedRig, IAutoMovieRigRange } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IRelationCoordinates } from "./IRelationCoordinates";
import type { IRelationLack } from "./IRelationLack";
import type { IRigBox } from "./IRigBox";
import { refuseAsking } from "./refuseAsking";
import { setCoordinates } from "./setCoordinates";

/** Greatest number of full turns of one coordinate over which its followers may come back. */
const TURNS: number = 64;
/** Turns by which a follower may miss its start and still counts as back, as rounding. */
const BACK: number = 1e-9;

/**
 * Take the range of each coordinate that follows no other one.
 *
 * A turn without a range goes around as often as all its followers need to be back at
 * their start, half before its rest value and half behind it. So nothing that the rig
 * can do is left out, and nothing comes twice but whole rounds. A coordinate with one
 * value is no parameter.
 *
 * @param ranges The range of every coordinate, narrowed by the request.
 * @param errors Receives each slide without a range.
 * @returns The box, or what is missing for one: the end of a slide, or a number of turns
 *   that brings all followers of a turn back.
 */
export function prepareRigBox(
  rig: IAutoMovieResolvedRig,
  coordinates: IRelationCoordinates,
  ranges: readonly IAutoMovieRigRange[],
  errors: StagedFinding[],
): IRigBox | IRelationLack {
  const still: Float64Array = Float64Array.from(rig.coordinates, ({ rest }) => rest);
  const parameters: number[] = [];
  const domain: IRigBox["domain"][number][] = [];
  const endless: string[] = [];
  for (const coordinate of coordinates.free) {
    const { of, axis, unit, rest }: IAutoMovieResolvedCoordinate = rig.coordinates[coordinate]!;
    const { least, most } = ranges[coordinate]!;
    if (least === most) {
      still[coordinate] = least;
      continue;
    }
    parameters.push(coordinate);
    if (least > -Infinity && most < Infinity) {
      domain.push({ from: least, to: most });
      continue;
    }
    if (unit !== "deg") {
      endless.push(of);
      errors.push(refuseAsking(["within"], {
        kind: "missing", value: of, expected: `The least and the greatest value of "${of}"`,
        reason: `"${of}"${axis === null ? "" : ` slides along "${axis}"`} without an end, so what holds over all its values is not tested.`,
        fix: `State the range of "${of}", in the rig or in "within".`,
      }));
      continue;
    }
    const turns: number | null = turnsBack(coordinate);
    if (turns === null) return { untested: false, missing: `A number of turns of "${of}" up to ${TURNS} after which all that follows it is back.` };
    const around: number = 360 * turns;
    domain.push(
      least > -Infinity ? { from: least, to: least + around }
      : most < Infinity ? { from: most - around, to: most }
      : { from: rest - around / 2, to: rest + around / 2 });
  }
  if (endless.length > 0) return { untested: true, missing: `The least and the greatest value of ${endless.map((name) => `"${name}"`).join(", ")}.` };
  return { rig, coordinates, parameters, domain, ranges, still };

  /** The least number of full turns after which every follower has turned fully as well. */
  function turnsBack(leader: number): number | null {
    const before: Float64Array = still.slice(), after: Float64Array = still.slice();
    before[leader] = 0;
    after[leader] = 1;
    setCoordinates(coordinates.rules, before);
    setCoordinates(coordinates.rules, after);
    const ratios: number[] = [];
    for (const { coordinate, leaders, rows } of coordinates.rules) {
      const { unit, link } = rig.coordinates[coordinate]!;
      const ratio: number = after[coordinate]! - before[coordinate]!;
      // A channel moves nothing. A slide never comes back, and a table has no one ratio.
      if (link === -1) continue;
      if (rows !== null ? before[leaders[0]!] !== after[leaders[0]!] : unit !== "deg" && ratio !== 0) return null;
      ratios.push(ratio);
    }
    for (let turns: number = 1; turns <= TURNS; ++turns)
      if (ratios.every((ratio) => Math.abs(ratio * turns - Math.round(ratio * turns)) <= BACK)) return turns;
    return null;
  }
}
