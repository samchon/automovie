import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { frameSlots } from "../frame-adding/frameSlots";
import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import { borderSpeed } from "../schedule-setting/borderSpeed";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { askTie } from "../stated-ties/askTie";
import type { AskedDirection } from "./AskedDirection";
import type { StatementAsk } from "./StatementAsk";
import { askHold } from "./askHold";
import { askKeys } from "./askKeys";
import { askMeasure } from "./askMeasure";
import { askRange } from "./askRange";
import { askSurfaces } from "./askSurfaces";
import { orderBounds } from "./orderBounds";
import { tellMeasured } from "./tellMeasured";

/**
 * Read from a statement what it asks of a pose at one second.
 *
 * A statement that wishes nothing of a pose gives an empty list. A wish for a speed or a force
 * gives none either, because no pose can fulfil it. What cannot be read is left out, and why is told.
 */
export function askStatement(
  props: Pick<AutoMovieKinematicsStatementMeasuring.IProps, "staging" | "second" | "side" | "seconds" | "ways" | "moved" | "rolled" | "tied">,
  number: number,
  findings: StagedFinding[],
  purpose: "solve" | "measure" = "solve",
  plans?: askStatement.IPlans,
): readonly StatementAsk[] {
  const { staging, second, side, seconds } = props;
  const { tolerance } = staging.staging;
  const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { statement, frames } = resolved;
  const hold = (
    meets: boolean,
    directions: Parameters<typeof askHold>[2],
    own: Partial<typeof tolerance> | undefined,
  ): readonly StatementAsk[] => {
    const met: Pick<typeof tolerance, "distance" | "angle"> = {
      ...tolerance,
      ...own,
    };
    const asked: readonly AskedDirection[] = askHold(resolved, number, directions, seconds, second, side, findings, plans?.holds).map((
      one,
      axis: number,
    ): AskedDirection =>
      (one?.type === "range" ? { type: "range", ...orderBounds(one, axis < 3 ? met.distance : met.angle, number, findings) } : one));
    // Where the surfaces begin to lie on each other they have not slipped yet, wherever that is. So only
    // those that rest at a chosen place ask for it there, and from then on for no slip like all others.
    const begins: boolean = meets && seconds[resolved.from] === second;
    const rests = begins ? (resolved.rests ?? null) : null;
    const speed: number = borderSpeed(resolved, seconds, second, side) ?? 0;
    const wanted: readonly AskedDirection[] = asked.map(
      (one, axis: number): AskedDirection => {
        if (
          begins && (axis === 0 || axis === 2) && (rests?.[axis === 0 ? 0 : 1] ?? null) === null
        )
          return null;
        if (speed === 0 || axis !== 1 || one?.type !== "range") return one;
        return {
          ...one,
          leastRate: one.leastRate + speed,
          mostRate: one.mostRate + speed,
        };
      },
    );
    const touch = meets
      ? askSurfaces(
          staging,
          resolved,
          number,
          wanted,
          props.rolled ?? [],
          findings,
          rests,
        )
      : { surfaces: null, directions: wanted };
    return [
      { type: "hold", a: frames[0]!, b: frames[1]!, ...touch, tolerance: met },
    ];
  };

  switch (statement.type) {
    case "relation":
      return hold(
        statement.meet === "surfaces",
        statement.hold ?? {},
        statement.tolerance,
      );
    case "goal": {
      if (statement.aim.type === "frame")
        return hold(false, statement.aim.hold ?? {}, statement.aim.tolerance);
      let measures = plans?.measures.get(number);
      if (!measures) {
        measures = resolveMeasures(resolved, seconds);
        plans?.measures.set(number, measures);
      }
      const { readers, aim } = measures;
      const reader: IMeasureReader = readers[0]!;
      const own: number = aim!.tolerance ??
        (reader.type === "angle" ? tolerance.angle : tolerance.distance);
      const asked = orderBounds(askRange(aim!, second, side), own, number, findings);
      if (!plans || (reader.type !== "cover" && reader.type !== "volume" && reader.type !== "comfort"))
        return askMeasure(staging, number, reader, asked, own, findings);
      // The cut changes the bounds, never the geometry of a site or the
      // stated comfort law. Replay a missing preparation at each use.
      plans.prepared ??= new Map();
      const prepared = plans.prepared;
      const known = prepared.get(number);
      if (known) {
        findings.push(...known.findings);
        return known.ask ? [{ ...known.ask, asked }] : [];
      }
      const start = findings.length;
      const result = askMeasure(staging, number, reader, asked, own, findings);
      const ask = result[0];
      if (!ask || ask.type === "seen" || ask.type === "comfort")
        prepared.set(number, { ask, findings: findings.slice(start) });
      return result;
    }
    case "keys": {
      const values = askKeys(resolved, statement, seconds, second, side, purpose, plans?.keys);
      if (purpose === "measure" && values.length === 0) return [];
      return [
        {
          type: "values",
          values,
          tolerance: { ...tolerance, ...statement.tolerance },
        },
      ];
    }
    case "path": {
      if (statement.course.type === "rate") return [];
      const way: AutoMovieKinematicsStatementMeasuring.IWay | undefined = props.ways.find(
        (one) => one.statement === number,
      );
      if (way === undefined) {
        findings.push(
          tellMeasured(
            number,
            "missing",
            "The place of the way at this second",
            "A frame follows a way, and where the way is at this second is not given, so the pose does not follow it.",
            "Lay and time the way first, and hand its place on.",
          ),
        );
        return [];
      }
      return [
        {
          type: "place",
          frame: frames[0]!,
          in: frames[1]!,
          at: way.at,
          velocity: way.velocity,
          shift: true,
          turn: statement.course.attitude.type !== "free",
          tolerance: { ...tolerance, ...statement.tolerance },
        },
      ];
    }
    case "addition": {
      const moved = props.moved.filter((one) => one.statement === number);
      const slot = frameSlots(statement.on);
      const placeOf = (
        { target, at, velocity }: AutoMovieKinematicsStatementMeasuring.IMoved,
      ) => {
        // Each frame of the list stands before the one whose axes its shift has.
        return {
          type: "place",
          frame: frames[slot(target)]!,
          at,
          velocity,
          tolerance,
          in: {
            type: "fixed",
            body: -1,
            link: -1,
            site: -1,
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        } as const;
      };
      return [
        ...moved.map((one): StatementAsk => ({ ...placeOf(one), shift: one.shift, turn: one.turn })),
        ...moved.filter(({ keeps }) => keeps === true).map((
          one,
        ): StatementAsk => ({ ...placeOf(one), shift: !one.shift, turn: !one.turn, kept: true })),
      ];
    }
    case "meeting":
      // Solids that may pass through each other keep no distance.
      return statement.law.type === "pass"
        ? []
        : [{ type: "solids", asked: null, tolerance: tolerance.distance }];
    case "coupling":
      return askTie(props, number, statement, findings);
    case "base":
    case "condition":
    case "cut":
    case "influence":
    case "instant":
    case "lock":
    case "manner":
    case "release":
    case "replace":
    case "set":
    case "shape":
      return [];
  }
}

export declare namespace askStatement {
  /** Curves of a single staging and clock. No sampled answer is retained. */
  export interface IPlans {
    readonly seconds: Float64Array;
    readonly keys: askKeys.Plans;
    readonly holds: askHold.Plans;
    readonly measures: Map<number, ReturnType<typeof resolveMeasures>>;
    prepared?: Map<number, {
      readonly ask: Extract<StatementAsk, { type: "seen" | "comfort" }> | undefined;
      readonly findings: readonly StagedFinding[];
    }>;
    readonly rates: Map<number, IMeasureBounds>;
  }
}
