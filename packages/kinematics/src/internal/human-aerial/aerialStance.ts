import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  AutoMovieHumanSide as Side,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseCurve } from "../human-action/poseCurve";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IAerialClock } from "./IAerialClock";
import type { IAerialInput } from "./IAerialInput";
import { aerialCompression } from "./aerialCompression";
import { aerialFoot } from "./aerialFoot";
import type { aerialSwing } from "./aerialSwing";

export function aerialStance(
  clock: IAerialClock,
  row: Reader.IAction,
  part: Extract<IHumanAction.Part, { type: "flightTakeoff" | "flightLand" }>,
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  times: ReadonlyMap<string, number>,
  start: number,
  end: number,
  station?: IAerialInput["station"],
  swing?: ReturnType<typeof aerialSwing>,
): IAutoMovieResult<IStance, IAutoMovieCompilerFinding, null> {
  const fail = (field: string, reason: string, kind: string = "service") =>
    motionFailure(
      "motion.aerial",
      kind,
      row.action,
      "a measured rigid stance",
      reason,
      ["props", field],
    );
  const { performer, action, occurrence } = row;
  const push = part.type === "flightTakeoff" ? part.props : undefined;
  const land = part.type === "flightLand" ? part.props : undefined;
  if (part.props.give)
    return fail("give", "A yielding surface requires a measured support response.");
  if (land?.target)
    return fail("target", "A separate foot target requires a fitted arrival posture.");
  if (push?.heel !== undefined && !(push.heel > 0 && push.heel <= 45))
    return fail("heel", "The requested heel rise is outside (0, 45] degrees.", "range");
  const selected = part.props.feet ?? "both";
  if (selected !== "both" && selected !== "left" && selected !== "right")
    return fail("feet", "This arrival needs a side selection, stagger or trunk contact.");
  const frame = push ? clock.entry : clock.exit;
  const velocity: Vector = push ? clock.launch : clock.impact;
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const travel: Vector = push ? V.subtract(clock.origin, frame.position) : zero;
  const support = push?.support ??
    land?.on ??
    { kind: "ground" as const, height: frame.position.y };
  const plane = support.kind === "prop"
    ? station?.(support.subject, support.point)
    : support.frame;
  if (
    support.kind === "prop" &&
    (!plane ||
    support.materialParticle !== undefined ||
    support.affordance)
  )
    return fail("on", "The selected support needs a fixed material frame.", "reference");
  const height: number = plane?.position.y ??
    (support.kind === "ground" ? (support.height ?? 0) : frame.position.y);
  if (frame.rotation.x || frame.rotation.z || plane?.rotation.x || plane?.rotation.z ||
      !(Math.abs(height - frame.position.y) <= Tolerance.FILM_SITE))
    return fail("on", "The support must be level at the displayed feet.", "support");
  const feet: NonNullable<ReturnType<typeof aerialFoot>>[] = [];
  for (const side of ["left", "right"] as const) {
    const foot = aerialFoot(rig, bones, side, frame, travel, push?.heel);
    if (!foot)
      return fail("feet", "The sole or pivot cannot be reached from the measured leg.", "reach");
    feet.push(foot);
  }
  const span: number = end - start;
  if (
    push?.lowest !== undefined &&
    (push.descent !== undefined ||
    !times.has(push.lowest))
  )
    return fail("lowest", "Provide either a named low point or a descent fraction.", "timing");
  const low: number | undefined = push?.lowest !== undefined
    ? times.get(push.lowest)
    : push?.descent === undefined
      ? undefined
      : start + span * push.descent;
  const running = !!push &&
    "type" in push.launch &&
    push.launch.type === "course" &&
    push.launch.travel === "entered";
  const heading = Q.rotateVector(frame.rotation, { x: 0, y: 0, z: 1 });
  const compression = aerialCompression(
    feet,
    start,
    end,
    push ? velocity.y : -velocity.y,
    !!push,
    running,
    part.props.depth,
    low,
    !!push && clock.driveSeconds !== undefined,
    push?.stroke,
    V.dot(velocity, heading),
    velocity.x === 0 && velocity.z === 0,
  );
  if (!compression)
    return fail("depth", "The knee depth and available stroke cannot meet the velocity.", "reach");
  const { lowest, curve, back } = compression;
  const arms = swing?.prepare(start, lowest, end);
  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  function bearing(side: Side): boolean {
    return selected === "both" || side === selected;
  }
  for (const foot of feet) {
    if (!bearing(foot.side)) continue;
    const name = `${foot.side}Foot` as const;
    const contact = {
      performer,
      action,
      part: name,
      start,
      end,
      support,
      counterpart: null,
    };
    contacts.push({
      ...contact,
      kind: "plant",
      end: foot.heel ? lowest : end,
      socket: { type: "point", point: foot.flat.socket },
    });
    if (foot.heel) contacts.push({ ...contact, kind: "pivot", start: lowest,
      socket: { type: "point", point: foot.pivot.socket } });
    if (land) footfalls.push({
      id: JSON.stringify([performer, action, occurrence.path, occurrence.iterations, "landing", name, start]),
      performer, foot: name, filmSecond: start, point: foot.flat.site, velocity,
    });
  }
  function level(axis: "x" | "z") {
    const initial: number = frame.position[axis];
    return poseCurve([
      { second: start, value: initial, velocity: push && !running ? 0 : velocity[axis] },
      ...(back || (push && clock.driveSeconds !== undefined)
        ? [{ second: lowest, value: initial - heading[axis] * back, velocity: 0 }] : []),
      { second: end, value: initial + travel[axis], velocity: push ? velocity[axis] : 0 },
    ]);
  }
  const x = level("x"), z = level("z");
  if (
    !(x.speed + x.extent + z.speed + z.extent + Math.abs(height) + curve.extent <=
    Number.MAX_VALUE)
  )
    return fail("time", "The support trajectory exceeds the available range.", "range");
  function at(second: number, left: boolean): ITravelPose {
    const a = x.at(second, left), b = curve.at(second, left), c = z.at(second, left);
    const position: Vector = {
      x: a.value,
      y: frame.position.y + b.value,
      z: c.value,
    };
    const limbs: ITravelPose["limbs"] = {};
    for (const foot of feet) {
      const pivot: boolean = !!foot.heel &&
        (second > lowest ||
        (second === lowest &&
        !left));
      const held = pivot
        ? foot.at(Unit.smoothstep((second - lowest) / (end - lowest)))
        : foot.flat.frame;
      const planted: boolean = bearing(foot.side);
      limbs[`${foot.side}Leg`] = {
        point: held.position, rotation: held.rotation, bend: V.add(position, foot.pole),
        planted, reach: "exact", contact: planted ? (pivot ? foot.pivot : foot.flat).socket : undefined,
      };
    }
    return {
      root: { position, rotation: frame.rotation },
      velocity: { x: a.rate, y: b.rate, z: c.rate },
      angularVelocity: zero,
      joints: arms?.(second, left) ?? [],
      limbs,
    };
  }
  return {
    success: true,
    value: {
      contacts,
      footfalls,
      knots: [start, lowest, end],
      at,
      feet,
      lowest,
    },
  };
}

interface IStance extends ISupportTrack {
  readonly lowest: number;
  readonly feet: readonly NonNullable<ReturnType<typeof aerialFoot>>[];
}
