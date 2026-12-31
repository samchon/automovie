import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingLatch,
  IAutoMovieRigCouplingLoop,
  IAutoMovieRigCouplingRod,
  IAutoMovieRigCouplingSum,
  IAutoMovieRigCouplingSwing,
  IAutoMovieRigCouplingTable,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { tableClosureFault } from "../articulated-rig/tableClosureFault";
import { boundSum } from "../rig-room/boundSum";
import { boundsOf } from "../rig-room/boundsOf";
import { DIRECTION_NAMES } from "./DIRECTION_NAMES";
import type { IReadingRemedy } from "./IReadingRemedy";
import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkBreaking } from "./checkBreaking";
import { checkCoordinateRings } from "./checkCoordinateRings";
import { checkDirection } from "./checkDirection";
import { checkNumber } from "./checkNumber";
import { checkRange } from "./checkRange";
import { checkRigHold } from "./checkRigHold";
import { checkRising } from "./checkRising";
import { findRigCoordinate } from "./findRigCoordinate";
import { findRigCoordinates } from "./findRigCoordinates";
import { readRigFrame } from "./readRigFrame";
import { readRigTie } from "./readRigTie";
import { refuseName } from "./refuseName";
import { writeRigRod } from "./writeRigRod";
import { writeRigSum } from "./writeRigSum";
import { writeRigSwing } from "./writeRigSwing";
import { writeRigTable } from "./writeRigTable";

/** Find what all couplings name and test that some pose can meet each of them. */
export function readRigCouplings(
  layout: IRigLayout,
  report: IReadingReport,
): readonly IAutoMovieResolvedRig.ICoupling[] {
  const { rig, coordinates, numbers } = layout;
  const least: Float64Array = Float64Array.from(
    coordinates,
    (one) => one.least,
  );
  const most: Float64Array = Float64Array.from(coordinates, (one) => one.most);
  /** Ids of the joints that are balls. */
  const balls: ReadonlySet<string> = new Set(
    (rig.joints ?? []).flatMap(({ id, motion }) => (motion.type === "ball"
      ? [id]
      : [])),
  );
  const leaders: (readonly number[])[] = coordinates.map(
    (): readonly number[] => [],
  );
  /** Number of the coupling that gives each coordinate its value, -1 for none. */
  const givers: number[] = coordinates.map((): number => -1);
  const couplings: readonly IAutoMovieResolvedRig.ICoupling[] = (rig.couplings ?? []).flatMap((
    coupling,
    index: number,
  ): readonly IAutoMovieResolvedRig.ICoupling[] => {
    const segments: ReadingPath = ["couplings", index];
    const read: IAutoMovieResolvedRig.ICoupling | null =
      coupling.type === "sum" ? readSum(coupling, segments)
      : coupling.type === "table" ? readTable(coupling, segments, index)
      : coupling.type === "rod" ? readRod(coupling, segments, index)
      : coupling.type === "swing" ? readSwing(coupling, segments, index)
      : coupling.type === "loop" ? readLoop(coupling, segments)
      : readLatch(coupling, segments);
    return read ? [read] : [];
  });
  const leads = (index: number): string => (rig.couplings![index]!.type === "swing"
    ? "ball"
    : "leader");
  checkCoordinateRings(
    layout,
    report,
    leaders,
    (follower: number): ReadingPath => [
      "couplings",
      givers[follower]!,
      leads(givers[follower]!),
    ],
    "their value",
  );
  return couplings;

  /**
   * Note what always gives a coordinate its value, and refuse a second one. Ties that bind
   * for a while take turns, as the wheels of a gear do, so what two of them say at one time
   * is told where they are played.
   */
  function follow(
    segments: ReadingPath,
    index: number,
    follower: number,
    by: readonly number[],
  ): void {
    if (tieOf(index) !== undefined) return;
    const { of }: IAutoMovieResolvedCoordinate = coordinates[follower]!;
    if (givers[follower]! >= 0)
      refuse("duplicate", [...segments, "follower"], of, "One coupling for each follower", `couplings.${givers[follower]!} already gives "${of}".`, "Remove one of both couplings.");
    else [leaders[follower], givers[follower]] = [by, index];
  }

  /** What has to be met for a coupling to bind, if anything has. */
  function tieOf(index: number): object | undefined {
    const coupling: IAutoMovieRigCoupling = rig.couplings![index]!;
    return "while" in coupling ? coupling.while : undefined;
  }

  /** Refuse a law of which the follower can take no value, nor one on the side that a one way leaves open. */
  function meet(
    segments: ReadingPath,
    field: string,
    coupling: IRigLaw,
  ): void {
    // What counts from the value that it finds can lie anywhere.
    if (coupling.engaged) return;
    const { least, most }: IAutoMovieRigRange = boundLaw(coupling);
    const to: IAutoMovieRigRange = coordinates[coupling.follower]!;
    const way: number = coupling.oneWay?.sign ?? 0;
    if ((way >= 0 && least > to.most) || (way <= 0 && most < to.least))
      refuse("conflict", [...segments, field], [least, most], `Values that meet the follower's range from ${to.least} to ${to.most}`, "No value of the coupling can be taken.", "Widen the follower's range or correct the coupling.");
  }

  /** Bound what a law gives while it binds, whatever engages it and whichever way it goes. */
  function boundLaw(
    { while: _while, engaged: _engaged, oneWay: _oneWay, ...law }: IRigLaw,
  ): IAutoMovieRigRange {
    return boundsOf(layout, law, law.follower, least, most)!;
  }

  function readSum(
    coupling: IAutoMovieRigCouplingSum,
    segments: ReadingPath,
  ): IAutoMovieResolvedRig.ISum | null {
    const { terms, range, holds } = coupling;
    const before: number = report.errors.length;
    const counted: writeRigSum.ICounted[] = [];
    const found: Set<number> = new Set();
    /** What stands by its own value already, with the coordinate that multiplies it. */
    const plain: Set<string> = new Set();
    checkRange(report, [...segments, "range"], range);
    if (terms.length === 0)
      refuse("missing", [...segments, "terms"], null, "One term at least", "The sum has no term, so it says nothing.", "State its terms, or remove the coupling.");
    const tie: IAutoMovieResolvedRig.ITie = readRigTie(
      layout,
      report,
      segments,
      coupling,
    );
    terms.forEach((
      { coordinate, factor, count, table, times: by },
      term: number,
    ): void => {
      const place: ReadingPath = [...segments, "terms", term];
      if (count) {
        if (!(Number.isSafeInteger(factor) && factor > 0))
          refuse("range", [...place, "factor"], factor, "A positive whole count", "A counted coupling factor must be a positive safe integer.", "State a positive whole number.", false, { at: place });
      } else if (factor === 0)
        refuse("range", [...place, "factor"], factor, "A factor that is not 0", "The term says nothing.", "Remove the term.", false, { at: place });
      if (table)
        checkRising(report, [...place, "table", "rows"], "at", table.rows.map((
          { at },
        ): number => at), 2);
      const other: number = by === undefined
        ? -1
        : (findRigCoordinate(layout, report, [...place, "times"], by) ?? -1);
      for (
        const number of
        findRigCoordinates(layout, report, [...place, "coordinate"], coordinate) ?? []
      ) {
        const product: string = by === undefined ? `${number}` : `${number}*${other}`;
        if (table === undefined && plain.has(product))
          refuse("duplicate", [...place, "coordinate"], coordinate.of, "One term for a coordinate and what multiplies it", `"${coordinate.of}" stands in the sum already.`, "Add up both factors.");
        if (table === undefined) plain.add(product);
        found.add(number);
        counted.push({ number, term, times: other });
      }
    });
    const held: number | null = holds === undefined
      ? null
      : findRigCoordinate(layout, report, [...segments, "holds"], holds);
    if (held !== null && found.has(held) === false)
      refuse("reference", [...segments, "holds"], holds!.of, "A coordinate of the sum", `"${holds!.of}" is no term of the sum, so the sum bears nothing of it.`, "Name one of the terms.");
    if (report.errors.length > before) return null;
    const sum: IAutoMovieResolvedRig.ISum = {
      ...writeRigSum(coupling, counted, held),
      ...tie,
    };
    const { least, most }: IAutoMovieRigRange = boundSum(
      sum,
      (one: number): IAutoMovieRigRange => coordinates[one]!,
    );
    if (
      tie.engaged === undefined && (least > range.most || most < range.least)
    )
      refuse("conflict", [...segments, "range"], [range.least, range.most], `A range that meets the possible sums from ${least} to ${most}`, "No pose reaches the range of the sum.", "Widen the range of the sum or those of its coordinates.");
    return sum;
  }

  function readTable(
    coupling: IAutoMovieRigCouplingTable,
    segments: ReadingPath,
    index: number,
  ): IAutoMovieResolvedRig.ITable | null {
    const { leader, follower, rows, repeats } = coupling;
    const tie: IAutoMovieResolvedRig.ITie = readRigTie(
      layout,
      report,
      segments,
      coupling,
    );
    const rising: boolean = checkRising(
      report,
      [...segments, "rows"],
      "leader",
      rows.map((row): number => row.leader),
      2,
    );
    const fault = tableClosureFault(coupling, segments);
    if (fault) addFinding(report, fault);
    const first: number | null = findRigCoordinate(
      layout,
      report,
      [...segments, "leader"],
      leader,
    );
    const second: number | null = findRigCoordinate(
      layout,
      report,
      [...segments, "follower"],
      follower,
    );
    if (first === null || second === null) return null;
    follow(segments, index, second, [first]);
    if (!rising || fault) return null;
    const from: IAutoMovieRigRange = coordinates[first]!;
    if (
      repeats === undefined && (rows[0]!.leader > from.least ||
      rows[rows.length -
      1]!.leader < from.most)
    )
      refuse("range", [...segments, "rows"], [rows[0]!.leader, rows[rows.length - 1]!.leader], `Rows from ${from.least} to ${from.most}, the range of the leader`, "The table does not cover its leader.", "Add the missing rows, or narrow the leader's range.");
    const read: IAutoMovieResolvedRig.ITable = {
      ...writeRigTable(coupling, first, second),
      ...tie,
    };
    meet(segments, "rows", read);
    return read;
  }

  function readRod(
    coupling: IAutoMovieRigCouplingRod,
    segments: ReadingPath,
    index: number,
  ): IAutoMovieResolvedRig.IRod | null {
    const { leader, follower, crank, rod, offset = 0 } = coupling;
    const tie: IAutoMovieResolvedRig.ITie = readRigTie(
      layout,
      report,
      segments,
      coupling,
    );
    const crankOk: boolean = checkNumber(report, [...segments, "crank"], crank, { above: 0, unit: "m" });
    const minRod: number = (crank > 0 ? crank : 0) + Math.abs(offset);
    let rodOk: boolean = false;
    if (rod > minRod && rod < Infinity) {
      rodOk = true;
    } else {
      addFinding(report, {
        kind: "range",
        segments: [...segments, "rod"],
        value: rod,
        expected: `A number above ${minRod}`,
        reason: `rod is ${rod} m for follower "${follower.of}" driven by "${leader.of}", which cannot clear crank ${crank} m${offset !== 0 ? ` and offset ${offset} m` : ""}.`,
        fix: `State rod above ${minRod} m so follower "${follower.of}" stays connected across the stroke.`,
        feasible: {
          kind: "range",
          minimum: minRod,
          maximum: null,
          unit: "m",
          open: "minimum",
        },
      });
    }
    const sound: boolean = crankOk && rodOk;
    const found: readonly (number | null)[] = ([["leader", leader, "deg", "turns"], ["follower", follower, "m", "slides"]] as const).map(
      ([field, name, unit, does]): number | null => {
        const number: number | null = findRigCoordinate(
          layout,
          report,
          [...segments, field],
          name,
        );
        if (number === null || coordinates[number]!.unit === unit)
          return number;
        refuse(
          "reference",
          [...segments, field],
          name.of,
          `A coordinate that ${does}`,
          `"${name.of}" is counted in ${coordinates[number]!.unit}.`,
          `Name a coordinate that ${does}, or state a table.`,
        );
        return null;
      },
    );
    const [first, second]: readonly (number | null)[] = found;
    if (typeof first !== "number" || typeof second !== "number") return null;
    follow(segments, index, second, [first]);
    if (sound === false) return null;
    const read: IAutoMovieResolvedRig.IRod = {
      ...writeRigRod(coupling, first, second),
      ...tie,
    };
    meet(segments, "crank", read);
    return read;
  }

  function readSwing(
    coupling: IAutoMovieRigCouplingSwing,
    segments: ReadingPath,
    index: number,
  ): IAutoMovieResolvedRig.ISwing | null {
    const { ball, from, follower, rows } = coupling;
    const tie: IAutoMovieResolvedRig.ITie = readRigTie(
      layout,
      report,
      segments,
      coupling,
    );
    const sound: boolean = [
      checkDirection(report, [...segments, "from"], from),
      ...rows.map(({ angle }, row: number): boolean => checkNumber(report, [...segments, "rows", row, "angle"], angle, { least: 0, most: 180, unit: "deg" })),
      checkRising(report, [...segments, "rows"], "angle", rows.map((
        { angle },
      ): number => angle), 2),
    ].every(Boolean);
    const named: boolean = balls.has(ball);
    if (named === false)
      refuseName(report, [...segments, "ball"], ball, "a joint that is a ball", balls);
    const second: number | null = findRigCoordinate(
      layout,
      report,
      [...segments, "follower"],
      follower,
    );
    if (named === false || second === null) return null;
    const first: number =
      numbers.get(ball)?.find((one) => coordinates[one]!.motion === "swing-x") ??
        -1;
    if (coordinates[second]!.of === ball) {
      refuse(
        "reference",
        [...segments, "follower"],
        follower.of,
        "A coordinate of another joint than the ball",
        `"${ball}" would follow its own swing.`,
        "Name the coordinate that goes along with the ball.",
      );
      return null;
    }
    // A ball in a rig whose joints make no tree has no number.
    if (first < 0) return null;
    follow(segments, index, second, [first, first + 1]);
    if (sound === false) return null;
    const read: IAutoMovieResolvedRig.ISwing = {
      ...writeRigSwing(coupling, first, second),
      ...tie,
    };
    meet(segments, "rows", read);
    tellCorners(read, segments);
    return read;
  }

  /** Tell where the angle turns back at once from 0 or 180 degrees while its row is not flat there. */
  function tellCorners(
    swing: IAutoMovieResolvedRig.ISwing,
    segments: ReadingPath,
  ): void {
    // The law that gives the angle itself bounds the angles that the ball can have.
    const angles: IAutoMovieRigRange = boundLaw({
      ...swing,
      rows: Float64Array.of(0, 0, 180, 180),
    });
    const { rows } = swing;
    const last: number = rows.length - 2;
    for (const [end, row, next] of [
      [0, 0, 2],
      [180, last, last - 2],
    ] as const) {
      const slope: number = (rows[next +
        1]! -
        rows[row +
        1]!) /
        (rows[next]! -
        rows[row]!);
      if (
        rows[row] !== end ||
        slope === 0 ||
        angles.least > end ||
        angles.most < end
      )
        continue;
      const jump: number = 2 * Math.abs(slope);
      refuse(
        "range",
        [...segments, "rows", row / 2],
        slope,
        `A follower that does not change beside ${end} degrees`,
        `Where the ball swings through ${end} degrees the angle turns back at once. The follower changes its speed there by ${jump} for each degree per second of the ball.`,
        `Give the row beside ${end} degrees the same value.`,
        true,
      );
    }
  }

  function readLoop(
    { a, b, hold, breaks }: IAutoMovieRigCouplingLoop,
    segments: ReadingPath,
  ): IAutoMovieResolvedRig.ILoop | null {
    checkBreaking(report, [...segments, "breaks"], breaks);
    const [first, second] = [
      readRigFrame(layout, report, [...segments, "a"], a),
      readRigFrame(layout, report, [...segments, "b"], b),
    ];
    if (first && second && first.link === second.link)
      refuse("reference", [...segments, "b"], b, "A frame on another link than a", `"${a}" and "${b}" stand on one link and cannot move apart.`, "Name the frame on the other branch.");
    checkRigHold(report, [...segments, "hold"], hold, false);
    if (DIRECTION_NAMES.every((name): boolean => hold[name]?.type === "open"))
      refuse("missing", [...segments, "hold"], null, "One direction at least that is not open", "The loop holds nothing.", "Hold a direction, or remove the loop.");
    return first && second && { type: "loop", a: first, b: second, hold };
  }

  function readLatch(
    { locked, by, free }: IAutoMovieRigCouplingLatch,
    segments: ReadingPath,
  ): IAutoMovieResolvedRig.ILatch | null {
    const first: number | null = findRigCoordinate(
      layout,
      report,
      [...segments, "locked"],
      locked,
    );
    const second: number | null = findRigCoordinate(
      layout,
      report,
      [...segments, "by"],
      by,
    );
    const sound: boolean = checkRange(report, [...segments, "free"], free);
    if (first === null || second === null) return null;
    if (first === second)
      refuse("range", [...segments, "by"], by.of, "Another coordinate than the locked one", `"${by.of}" would have to move to free itself.`, "Name the coordinate that frees it.");
    const range: IAutoMovieRigRange = coordinates[second]!;
    if (sound && (free.least > range.most || free.most < range.least))
      refuse("range", [...segments, "free"], [free.least, free.most], `A range that meets that of "${by.of}" from ${range.least} to ${range.most}`, `"${locked.of}" can never move.`, "Widen the range, or lock the coordinate by equal bounds.", true);
    return {
      type: "latch",
      locked: first,
      by: second,
      least: free.least,
      most: free.most,
    };
  }

  function refuse(
    kind: "range" | "reference" | "duplicate" | "conflict" | "missing",
    segments: ReadingPath,
    value: number | string | null | readonly number[],
    expected: string,
    reason: string,
    fix: string,
    warning: boolean = false,
    remedy?: IReadingRemedy,
  ): void {
    addFinding(report, {
      kind,
      segments,
      value,
      expected,
      reason,
      fix,
      warning,
      ...(remedy === undefined ? {} : { remedy }),
    });
  }
}

/** A coupling that gives one coordinate its value by a law of its own. */
type IRigLaw =
  | IAutoMovieResolvedRig.ITable
  | IAutoMovieResolvedRig.IRod
  | IAutoMovieResolvedRig.ISwing;
