import type {
  IAutoMovieMotionMovementLeggedAct as Act,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieVector3,
  IAutoMovieMotionLegged as Legged,
  IAutoMovieMotionMovementLeggedPose as Pose,
  IAutoMovieMotionMovementLeggedSpans as Spans,
} from "@automovie/interface";

// AutoMovie 7d7e401303, motion-compiler/movement/compileLeggedPoseKeys.ts.
// Project the local clock once, preserving exact endpoints at shared seams.
export function prepareLeggedKeys(
  source: Context.IData<Act | Pose | Spans>,
  trajectoryEnd?: number,
): Pick<Pose, "keys" | "shakes"> | null {
  const keys: Legged.IPoseKey[] = [];
  let shakes: Pose["shakes"];
  if (source.type === "leggedPose") {
    for (const key of source.keys) keys.push(key);
    shakes = source.shakes;
  } else if (source.type === "leggedSpans") {
    const times: number[] = [source.start];
    if (!source.spans.length || !Number.isFinite(source.start)) return null;
    for (const span of source.spans) {
      const a: number = times.at(-1)!;
      if (
        span.type === "trajectoryEnd" &&
        (trajectoryEnd === undefined ||
        !(span.wait >=
        0))
      )
        return null;
      const b: number = span.type === "length"
        ? a + span.seconds
        : trajectoryEnd! + span.wait;
      if (!(a < b && Number.isFinite(b) && Number.isFinite(b - a))) return null;
      times.push(b);
    }
    for (const { span, share, ...key } of source.keys) {
      if (
        !Number.isInteger(span) ||
        span < 0 ||
        span >= source.spans.length ||
        !(share >= 0 &&
        share <= 1)
      )
        return null;
      const a: number = times[span]!;
      const b: number = times[span + 1]!;
      keys.push({ ...key, time: share === 1 ? b : a + share * (b - a) });
    }
  } else {
    const { start, entry, hold, exit, program } = source;
    const held: number = start + entry;
    const release: number = held + hold;
    const end: number = release + exit;
    if (
      !(start < held &&
      held < release &&
      release < end &&
      Number.isFinite(end))
    )
      return null;
    keys.push({ time: start, posture: "stand", stop: true });
    let final: Act.IPose["reaches"];
    if (
      program.type !== "keyed" &&
      !(Number.isSafeInteger(program.count) &&
      program.count > 0)
    )
      return null;
    if (program.type === "steps") {
      const { limbs, sequence, stride, lift, count } = program;
      const total: number = sequence.length * count;
      const feet = new Set(source.table.limbs.map((limb) => limb.effector));
      if (!total || 2 * total + 2 > 0xffffffff || !(lift >= 0 &&
        Number.isFinite(lift)) ||
          limbs.length !== feet.size || new Set(limbs).size !== feet.size || !limbs.every((
            id,
          ) => feet.has(id)))
        return null;
      const places = new Map<string, IAutoMovieVector3>();
      function reaches(): Legged.IPoseReach[] {
        return Array.from(places, ([effector, point]) => ({
          effector,
          point,
          frame: "rest",
        }));
      }
      for (let i: number = 0; i < total; ++i) {
        const step = sequence[i % sequence.length]!;
        const cycle: number = Math.floor(i / sequence.length) + 1;
        const point = { x: stride.x * cycle, y: 0, z: stride.z * cycle };
        if (!step.limbs.length || !step.limbs.every((id) => limbs.includes(id)))
          return null;
        for (const id of step.limbs) places.set(id, { ...point, y: lift });
        keys.push({
          time: start + (i + 0.5) / total * entry,
          posture: "stand",
          planted: limbs.filter((id) => !step.limbs.includes(id)),
          reaches: reaches(),
          pitch: step.pitch,
        });
        for (const id of step.limbs) places.set(id, point);
        keys.push({
          time: start + (i + 1) / total * entry,
          posture: "stand",
          reaches: reaches(),
        });
      }
      final = reaches();
    } else {
      if (program.gather)
        keys.push({ ...program.gather, time: start + entry / 2 });
      if (program.type === "keyed") {
        for (const { share, ...key } of program.keys) {
          if (!(share >= 0 && share <= 1)) return null;
          keys.push({
            ...key,
            time: share === 1 ? release : held + share * hold,
          });
        }
        final = program.end?.reaches;
        shakes = program.shakes?.map(({ window, ...shake }) => ({
          ...shake, start: window === "act" ? start : held, end: window === "act" ? end : release,
        }));
      } else {
        const { pair, count, advance, finish } = program;
        const last: number = 2 * count -
          (finish === "first" ? 2 : finish === "second" ? 1 : 0);
        if (last + keys.length + 2 > 0xffffffff) return null;
        function landing(
          ids: readonly string[],
          z: number,
        ): Legged.IPoseReach[] {
          return ids.map((effector) => ({
            effector,
            frame: "rest",
            point: { x: 0, y: 0, z },
          }));
        }
        for (let i: number = 0; i <= last; ++i) {
          const share: number = last ? i / last : 0.5;
          keys.push({
            ...pair[i % 2]!,
            time: share === 1 ? release : held + hold * share,
            ...(advance && !(i % 2) ? { reaches: landing(advance.landing, advance.length * (i / 2)) } : {}),
          });
        }
        if (advance) final = landing(advance.end, count * advance.length);
      }
    }
    keys.push({ time: end, posture: "stand", stop: true, reaches: final });
  }
  if (keys.length < 2 || keys.some(({ time }, i) => !Number.isFinite(time) ||
    (i && (!(time > keys[i - 1]!.time) || !Number.isFinite(time - keys[i - 1]!.time))))) return null;
  return { keys, shakes };
}
