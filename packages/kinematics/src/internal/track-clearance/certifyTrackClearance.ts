import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerTrackClearance as Clearance,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareTrackDistances } from "./prepareTrackDistances";
import { prepareTrackFigure } from "./prepareTrackFigure";

export function certifyTrackClearance(
  input: Clearance.IInput,
): Clearance.IResult {
  const { track, group, allowance, finest = 64 } = input;
  const { frames, fps, values } = track;
  const last: number = frames - 1;
  const terminal: number = track.duration ?? last / fps;
  const { from = 0, to = terminal } = input;
  const errors: Finding[] = [];
  function refuse(
    path: string,
    value: unknown,
    expected: string,
    reason: string,
  ): void {
    errors.push({
      domain: "compiler",
      kind: "invalid",
      severity: "error",
      producer: "motion.certifyTrackClearance",
      path: "$." + path,
      segments: path.split("."),
      sources: [],
      iterations: [],
      value,
      expected,
      reason,
      fix: "Supply " + expected + ".",
    });
  }
  const figure = track.figures?.[group];
  const order = track.orders[group];
  const width: number = track.orders.reduce(
    (sum, names) => sum + 7 * names.length,
    0,
  );
  const offset: number = track.orders.slice(0, group).reduce(
    (sum, names) => sum + 7 * names.length,
    0,
  );
  if (!figure || !order?.length)
    refuse("group", group, "a recorded figure", "Missing figure group");
  if (
    fps <= 0 ||
    frames < 1 ||
    !Number.isSafeInteger(frames) ||
    width * frames !== values.length ||
    (last === 0 ? terminal !== 0 : terminal <= (last - 1) / fps)
  )
    refuse("track.frames", frames, "a complete recording with increasing times", "Invalid frame layout or clock");
  if (from < 0 || from > to || to > terminal)
    refuse("from", [from, to], "an ordered interval in the recording", "Invalid clip");
  if (allowance < 0)
    refuse("allowance", allowance, "a nonnegative distance in metres", "Invalid allowance");
  let divisor: number = finest;
  while (divisor >= 2 && divisor % 2 === 0) divisor /= 2;
  if (!Number.isSafeInteger(finest) || divisor !== 1)
    refuse("finest", finest, "a positive power of two", "Invalid subdivision budget");
  if (!figure || !order?.length || errors.length)
    return { success: false, value: null, errors };

  const rows = new Map<string, number>();
  const parents = new Map(
    figure.bones.map((joint) => [joint.bone, joint.parent]),
  );
  const names = new Set(order);
  if (names.size !== order.length || parents.size !== figure.bones.length)
    refuse("track.figures", group, "unique joint names", "Duplicate joint");
  for (const [row, name] of order.entries()) {
    const bone: string = name.replace(/HalluxProximal$/u, "Toes");
    if (Object.hasOwn(AutoMovieGeometryBoneIndex, bone)) {
      if (rows.has(bone))
        refuse("track.orders", bone, "one row per bone", "Ambiguous bone");
      rows.set(bone, row);
    }
    const visited = new Set<string>();
    let next: string | null | undefined = name;
    while (next !== null) {
      if (next === undefined || !names.has(next) || visited.has(next)) {
        refuse(
          "track.figures",
          name,
          "a complete acyclic hierarchy",
          "Missing or cyclic parent",
        );
        break;
      }
      visited.add(next);
      next = parents.get(next);
    }
    for (let i = offset + row * 7 + 3; i < values.length; i += width)
      if (
        values[i] === 0 &&
        values[i +
        1] === 0 &&
        values[i +
        2] === 0 &&
        values[i +
        3] === 0
      ) {
        refuse(
          "track.values",
          i,
          "a nonzero quaternion",
          "Undefined joint rotation",
        );
        break;
      }
  }
  for (const { bone } of input.segments)
    if (!rows.has(bone))
      refuse("segments", bone, "a recorded bone", "The track carries no " + bone);
  if (errors.length) return { success: false, value: null, errors };

  const reader = prepareTrackFigure(track, group, figure, width, offset);
  const { playback } = reader;
  const segments = prepareTrackDistances(input, rows);
  const padding = new Float64Array(order.length);
  const turns = new Float64Array(order.length);
  const report: Clearance.IReport = {
    intervals: 0,
    least: null,
    penetrations: [],
    uncertified: [],
  };
  const time = (frame: number): number => frame === last
    ? terminal
    : frame / fps;
  for (let frame = 0; frame < Math.max(last, 1); ++frame) {
    const start: number = time(frame);
    const end: number = time(Math.min(frame + 1, last));
    const lo: number = Math.max(start, from);
    const hi: number = Math.min(end, to);
    if (
      lo > hi ||
      (lo === hi &&
      (from !== to ||
      (lo === end &&
      frame + 1 < last)))
    )
      continue;
    report.intervals++;
    let worst: Clearance.IWitness | null = null;
    function record(witness: Clearance.IWitness): void {
      if (!report.least || witness.distance < report.least.distance)
        report.least = witness;
      if (
        witness.distance < -allowance &&
        (!worst ||
        witness.distance < worst.distance)
      )
        worst = witness;
    }
    function sample(seconds: number, key?: number): ISample {
      if (key !== undefined) playback.snap(key);
      else playback.pose(frame, (seconds - start) / (end - start));
      const positions: Vector[] = [];
      const gaps = segments.map(({ row, distance }) => {
        const pose = key === undefined ? reader.read(row) : reader.key(key, row);
        positions.push(pose.position);
        return distance(pose, seconds, record);
      });
      return { positions, gaps };
    }
    // Exact keys retain packed positions and snapped rotations. Check these
    // separately from the one-sided limits of the articulated interpolation.
    if (lo === start) sample(lo, frame);
    if (hi === end && end !== start) sample(hi, frame + 1);
    if (lo === hi) {
      if (lo !== start && lo !== end) sample(lo);
    } else if (!worst) {
      playback.intervalBounds(frame, padding, turns);
      const stack = [
        { a: lo, b: hi, left: sample(lo), right: sample(hi), pieces: 1 },
      ];
      let unresolved: number = Infinity;
      while (stack.length && !worst) {
        const { a, b, left, right, pieces } = stack.pop()!;
        const share: number = (b - a) / (end - start);
        let bound: number = Infinity;
        for (const [i, { row, reach }] of segments.entries()) {
          // DLMF 3.3.5: the playback second-derivative chord remainder
          // scales quadratically. Rotation adds radius times half the arc
          // from the nearer endpoint. Fixed-solid distance is 1-Lipschitz.
          const travel: number = V.distance(left.positions[i]!, right.positions[i]!) / 2
            + padding[row]! * share * share + reach * turns[row]! * share / 2;
          bound =
            Math.min(bound, Math.min(left.gaps[i]!, right.gaps[i]!) - travel);
        }
        if (bound >= -allowance) continue;
        const mid: number = a + (b - a) / 2;
        if (pieces === finest || mid === a || mid === b) {
          unresolved = Math.min(unresolved, bound);
          continue;
        }
        const centre = sample(mid);
        stack.push(
          { a: mid, b, left: centre, right, pieces: pieces * 2 },
          { a, b: mid, left, right: centre, pieces: pieces * 2 },
        );
      }
      if (!worst && unresolved !== Infinity)
        report.uncertified.push({ from: lo, to: hi, bound: unresolved });
    }
    if (worst) report.penetrations.push(worst);
    if (from === to) break;
  }
  return { success: true, value: report };
}

interface ISample {
  positions: Vector[];
  gaps: number[];
}
