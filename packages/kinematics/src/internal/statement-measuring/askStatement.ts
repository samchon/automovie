import type { IAutoMovieResolvedStatement, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import type { AskedDirection } from "./AskedDirection";
import type { ISurfacesAsk } from "./ISurfacesAsk";
import type { StatementAsk } from "./StatementAsk";
import { askHold } from "./askHold";
import { askKeys } from "./askKeys";
import { askRange } from "./askRange";
import { askSurfaces } from "./askSurfaces";
import { refuseMeasured } from "./refuseMeasured";

/**
 * Read from a statement what it asks of a pose at one second.
 *
 * A statement that wishes nothing of a pose gives an empty list. A wish for a speed gives
 * none either, because no pose can fulfil it.
 */
export function askStatement(
  props: Pick<AutoMovieKinematicsStatementMeasuring.IProps, "staging" | "second" | "side" | "seconds" | "ways" | "moved">,
  number: number,
): IAutoMovieStagingResult<readonly StatementAsk[]> {
  const { staging, second, side, seconds } = props;
  const { tolerance } = staging.staging;
  const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { statement, frames } = resolved;
  const hold = (meets: boolean, directions: Parameters<typeof askHold>[2], own: Partial<typeof tolerance> | undefined): IAutoMovieStagingResult<readonly StatementAsk[]> => {
    const asked: IAutoMovieStagingResult<readonly AskedDirection[]> = askHold(resolved, number, directions, seconds, second, side);
    if (!asked.success) return asked;
    // Where the surfaces begin to lie on each other they have not slipped yet, wherever that is.
    const begins: boolean = meets && seconds[resolved.from] === second;
    // Just before it begins and just after it ends, both sides close in or part with the stated speed.
    const speed: number = statement.type !== "relation" ? 0
      : side === "left" && seconds[resolved.from] === second ? -(statement.begin?.speed ?? 0)
        : side === "right" && seconds[resolved.to] === second ? statement.end?.speed ?? 0 : 0;
    const wanted: readonly AskedDirection[] = asked.value.map((one, axis: number): AskedDirection => {
      if (begins && (axis === 0 || axis === 2)) return null;
      if (speed === 0 || axis !== 1 || one?.type !== "range") return one;
      return { ...one, leastRate: one.leastRate + speed, mostRate: one.mostRate + speed };
    });
    const surfaces: IAutoMovieStagingResult<ISurfacesAsk> | null = meets ? askSurfaces(staging, resolved, number, wanted) : null;
    if (surfaces !== null && !surfaces.success) return surfaces;
    return {
      success: true,
      value: [{ type: "hold", a: frames[0]!, b: frames[1]!, surfaces: surfaces?.value ?? null, directions: wanted, tolerance: { ...tolerance, ...own } }],
    };
  };

  switch (statement.type) {
    case "relation":
      return hold(statement.meet === "surfaces", statement.hold ?? {}, statement.tolerance);
    case "goal": {
      if (statement.aim.type === "frame") return hold(false, statement.aim.hold ?? {}, statement.aim.tolerance);
      const { readers, aim } = resolveMeasures(resolved, seconds);
      const reader: IMeasureReader = readers[0]!;
      const asked = askRange(aim!, second, side);
      const own: number = aim!.tolerance ?? (reader.type === "angle" ? tolerance.angle : tolerance.distance);
      if (reader.type === "rate") return { success: true, value: [] };
      if (reader.type === "solids") return { success: true, value: [{ type: "solids", asked, tolerance: own }] };
      if (reader.type === "distance" || reader.type === "angle" || reader.type === "coordinate")
        return { success: true, value: [{ type: "measure", reader, asked, tolerance: own }] };
      return refuseMeasured(
        number, "unsupported", "A measure of places, of turns, of one coordinate or of a distance",
        `The measure ${reader.type} needs forces, areas or time, and one pose does not have them.`,
        "State what the pose shall be, and leave this measure to a condition.",
      );
    }
    case "keys":
      return { success: true, value: [{ type: "values", values: askKeys(resolved, statement, seconds, second, side), tolerance: { ...tolerance, ...statement.tolerance } }] };
    case "path": {
      if (statement.course.type === "rate") return { success: true, value: [] };
      const way: AutoMovieKinematicsStatementMeasuring.IWay | undefined = props.ways.find((one) => one.statement === number);
      if (way === undefined)
        return refuseMeasured(
          number, "missing", "The place of the way at this second", "A frame follows a way, and where the way is at this second is not given.",
          "Lay and time the way first, and hand its place on.",
        );
      return {
        success: true,
        value: [{
          type: "place", frame: frames[0]!, in: frames[1]!, at: way.at, velocity: way.velocity, shift: true,
          turn: statement.course.attitude.type !== "free", tolerance: { ...tolerance, ...statement.tolerance },
        }],
      };
    }
    case "addition":
      return {
        success: true,
        value: props.moved.filter((one) => one.statement === number).map(({ target, at, velocity, shift, turn }): StatementAsk => {
          // Each frame of the list stands before the one whose axes its shift has.
          const before: number = statement.on.slice(0, target).filter((one) => one.type === "frame").length;
          return {
            type: "place", frame: frames[2 * before]!, at, velocity, shift, turn, tolerance,
            in: { type: "fixed", body: -1, link: -1, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
          };
        }),
      };
    case "meeting":
      // Solids that may pass through each other keep no distance.
      return { success: true, value: statement.law.type === "pass" ? [] : [{ type: "solids", asked: null, tolerance: tolerance.distance }] };
    case "base":
    case "condition":
    case "cut":
    case "influence":
    case "instant":
    case "lock":
    case "manner":
    case "replace":
    case "shape":
      return { success: true, value: [] };
  }
}
