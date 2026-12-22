import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanBase as Base,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { poseCurve } from "../human-action/poseCurve";
import type { IGaitContact } from "../human-gait/IGaitContact";
import type { IGaitMotion } from "../human-gait/IGaitMotion";
import type { IGaitPlan } from "../human-gait/IGaitPlan";
import { planFootwork } from "../human-gait/planFootwork";
import { prepareGuide } from "../human-gait/prepareGuide";
import { prepareStanceReference } from "../human-gait/prepareStanceReference";
import { motionFailure } from "../motion/motionFailure";
import type { IBearingCourse } from "./IBearingCourse";
import type { IStanceMeasure } from "./IStanceMeasure";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import { measureStance } from "./measureStance";
import { stepLift } from "./stepLift";
import { supportLength } from "./supportLength";
import { supportSocket } from "./supportSocket";
import { trackStance } from "./trackStance";

type Steps = Parameters<typeof planFootwork>[0]["steps"][number];
type Curve = ReturnType<typeof poseCurve>;
type IShare = ReturnType<Curve["at"]>;

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Prepare declared footfalls with the depth and the shifts of the hips.
 *
 * @param course The path of the prop that the body leans on, which its root
 *   follows. The root follows the feet when absent.
 */
export function prepareFootwork(
  input: ISupportInput, props: Omit<Base.IFootwork<string>, "phases">, course?: IBearingCourse,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, rig, bones, root, times } = input;
  const { action, performer, interval } = row;
  const start: number | undefined = times.get(props.start), end: number | undefined = times.get(props.end);
  function fail(
    field: string, reason: string, kind: string = "service", index?: number,
  ): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> {
    return motionFailure("motion.footwork", kind, action, "a measured step on the action clock", reason,
      index === undefined ? ["props", field] : ["props", field, index]);
  }
  if (start === undefined || end === undefined || start < interval.start || start >= end || end > input.end)
    return fail("start", "The footwork needs a positive window.", "timing");
  if (props.bounce) return fail("bounce", "Bounce needs a separate pelvis path.");
  const platform = props.on === undefined ? undefined : input.station({ type: "root", entity: props.on });
  if (props.on !== undefined && !platform) return fail("on", "The foot support is not stationary.", "reference");
  const measure: IStanceMeasure | undefined = measureStance(input);
  if (!measure) return fail("steps", "Both legs and soles must be measured.", "reference");
  const { entry, body, feet, soles } = measure;

  // The laws count from the action's start. Every instant goes back to the film as declared.
  const films: Map<number, number> = new Map();
  function clock(second: number): number {
    films.set(second - interval.start, second);
    return second - interval.start;
  }
  const seconds: number = clock(input.end);
  const supports: Map<IAutoMovieRigidTransform, Reader.IContact["support"]> = new Map();
  const targets: IAutoMovieVector3[] = [];
  const steps: Steps[] = [];
  for (const [index, step] of props.steps.entries()) {
    const { side, kept, point = "ball", stay, slide } = step;
    const leave: number | undefined = step.leave === undefined ? index ? undefined : start : times.get(step.leave);
    const land: number | undefined = times.get(step.time);
    if ((leave === undefined && step.leave !== undefined) || (leave !== undefined && leave < start) ||
        land === undefined || land > end) return fail("steps", "The step lies outside of the footwork.", "timing", index);
    const socket: IAutoMovieRigidTransform | undefined =
      supportSocket(rig, bones, `${side}Foot`, point + (side === "left" ? "Left" : "Right"));
    const target = input.station(step.target);
    if (!target || !socket) return fail("steps", "Missing footprint or " + point + ".", "reference", index);
    // The target gives the bearing point, and the entered or the target's attitude the sole about it.
    const { position, rotation } = target.frame;
    const attitude: IAutoMovieRigidTransform["rotation"] = kept
      ? Q.multiply(entry.feet[side].rotation, Q.inverse(soles[side].rotation))
      : Q.multiply(Q.multiply(rotation, { x: 0, y: 0, z: 1, w: 0 }), Q.inverse(socket.rotation));
    const place: IAutoMovieRigidTransform = Rigid.prepareCompose({
      rotation: attitude, position: V.subtract(position, Q.rotateVector(attitude, socket.position)) })(soles[side]);
    supports.set(place, platform?.support ?? target.support);
    targets.push(position);
    steps.push({ side, land: clock(land), place, ...(leave !== undefined && { leave: clock(leave) }),
      ...(stay !== undefined && { stay }), ...(slide && { slide }) });
  }
  const planned: ReturnType<typeof planFootwork> = planFootwork({ entry, body, steps, seconds });
  if (!planned.success) return planned;
  const plan: IGaitPlan = planned.value;
  const laid: (second: number) => IGaitMotion = prepareGuide(plan.guide);
  const lands: boolean = steps.some(({ slide, place }: Steps): boolean =>
    !slide && plan.contacts.some((contact: IGaitContact): boolean => contact.place === place));
  let lift: number = 0;
  if (lands) {
    const rise: ReturnType<typeof stepLift> = stepLift(props.lift, input);
    if (!rise.success) return rise;
    lift = rise.value;
  }

  // Each declared depth and shift says where the hips are at its instant.
  const depths: Map<number, number> = new Map([[clock(start), 0], [clock(end), 0]]);
  const shifts: Map<number, IAutoMovieVector3> = new Map([[clock(start), ORIGIN], [clock(end), ORIGIN]]);
  let last: number = -Infinity;
  for (const [index, { time, depth }] of (props.sink ?? []).entries()) {
    const second: number | undefined = times.get(time);
    if (second === undefined || second < start || second <= last || second > end)
      return fail("sink", "Unknown or unordered sink instant.", "timing", index);
    if (typeof depth !== "number" && "type" in depth) return fail("sink", "Knee flexion needs a crouch law.", "service", index);
    const metres: number | undefined = supportLength(depth, rig, performer);
    if (metres === undefined || metres < 0) return fail("sink", "Expected a measured nonnegative depth.", "range", index);
    depths.set(clock(second), metres);
    last = second;
  }
  function stands(side: AutoMovieHumanSide, second: number): IAutoMovieVector3 {
    return plan.contacts.filter(({ effector, start: from }: IGaitContact): boolean =>
      effector === `${side}Foot` && from <= second).at(-1)?.place?.position ?? entry.feet[side].position;
  }
  function middle(second: number): IAutoMovieVector3 {
    return V.scale(V.add(stands("left", second), stands("right", second)), 0.5);
  }
  const offset: IAutoMovieVector3 = V.subtract(entry.root.position, middle(0));
  last = -Infinity;
  for (const [index, { time, side, share }] of (props.weight ?? []).entries()) {
    const film: number | undefined = times.get(time);
    if (film === undefined || film < start || film <= last || film > end)
      return fail("weight", "Unknown or unordered weight instant.", "timing", index);
    if (typeof share !== "number" && "type" in share)
      return fail("weight", "The weight needs a resolved distance.", "service", index);
    const distance: number | undefined = supportLength(share, rig, performer);
    if (distance === undefined || distance < 0 || (typeof share === "number" && share > 1))
      return fail("weight", "Expected a share in [0,1] or a nonnegative distance.", "range", index);
    const second: number = clock(film);
    const centre: IAutoMovieVector3 = middle(second);
    const half: IAutoMovieVector3 = V.subtract(stands(side, second), centre);
    const length: number = Math.hypot(half.x, half.z);
    const part: number = typeof share === "number" ? share : length ? Math.min(distance / length, 1) : 0;
    const wanted: IAutoMovieVector3 = V.add(V.add(centre, offset), V.scale(half, part));
    shifts.set(second, { ...V.subtract(wanted, laid(second).position), y: 0 });
    last = film;
  }

  let yaw: Curve | undefined;
  if (course) {
    const inverse: IAutoMovieRigidTransform["rotation"] = Q.inverse(course.at(course.start).rotation);
    const angles: Map<number, number> = new Map([[clock(start), 0]]);
    let turned: number = 0;
    for (const film of course.knots) {
      const turn: IAutoMovieRigidTransform["rotation"] = Q.multiply(course.at(film).rotation, inverse);
      if (Q.rotateVector(turn, { x: 0, y: 1, z: 0 }).y < Math.cos(Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD))
        return fail("steps", "The course must rotate about the vertical.", "service");
      const angle: number = V.heading(Q.rotateVector(turn, { x: 0, y: 0, z: 1 }));
      turned = angle + 360 * Math.round((turned - angle) / 360);
      angles.set(clock(film), turned);
    }
    yaw = curve(angles);
    const guide: Set<number> = new Set([end, ...course.knots, ...course.transfers.map((swing): number => (swing.start + swing.end) / 2)]);
    for (const { leave, land } of steps) for (const second of [leave, land])
      if (second !== undefined) guide.add(films.get(second)!);
    for (const film of guide) {
      const origin: IAutoMovieVector3 | undefined = course.anchor(course.at(film));
      if (!origin) return fail("steps", "The upper arm cannot reach the course.", "reach");
      shifts.set(clock(film), { ...V.subtract(origin, laid(clock(film)).position), y: 0 });
    }
  }
  function curve(values: ReadonlyMap<number, number>): Curve {
    return poseCurve([...values].sort(([a]: readonly [number, number], [b]: readonly [number, number]): number => a - b)
      .map(([second, value]: readonly [number, number]) => ({ second, value, stop: true })));
  }
  function along(axis: "x" | "z"): Curve {
    return curve(new Map([...shifts].map(([second, shift]: readonly [number, IAutoMovieVector3]) => [second, shift[axis]] as const)));
  }
  const sink: Curve = curve(depths), x: Curve = along("x"), z: Curve = along("z");
  function guide(second: number): IGaitMotion {
    const own: IGaitMotion = laid(second);
    const dx: IShare = x.at(second, false), dy: IShare = sink.at(second, false), dz: IShare = z.at(second, false);
    const faced: IShare | undefined = yaw?.at(second, false);
    return {
      position: V.add(own.position, { x: dx.value, y: -dy.value, z: dz.value }),
      velocity: V.add(own.velocity, { x: dx.rate, y: -dy.rate, z: dz.rate }),
      heading: faced ? entry.root.heading + faced.value : own.heading, turning: faced ? faced.rate : own.turning,
    };
  }

  const reference: ReturnType<typeof prepareStanceReference> = prepareStanceReference({ performer, entry, feet, plans: [{
    start: interval.start, action, lift, plan, guide, film: (second: number): number | undefined => films.get(second),
    support: ({ effector, place }: IGaitContact): Reader.IContact["support"] => (place && supports.get(place)) ?? platform?.support ??
      input.entry.find((contact: Reader.IContact): boolean => contact.part === effector)?.support ??
      { kind: "ground", height: root.position.y },
  }] });
  const footfalls: Reader.IFootfall[] = steps.flatMap(({ side, slide, land, place }: Steps, index: number): Reader.IFootfall[] =>
    slide || !plan.contacts.some((contact: IGaitContact): boolean => contact.place === place) ? [] : [{
      id: JSON.stringify([performer, action, row.occurrence.path, row.occurrence.iterations, "footwork", index]),
      performer, filmSecond: films.get(land)!, foot: `${side}Foot`, point: targets[index]!, velocity: ORIGIN,
    }]);
  return { success: true, value: trackStance({ input, measure, reference, footfalls,
    knots: [...depths.keys(), ...shifts.keys()].map((second: number): number => films.get(second)!) }) };
}
