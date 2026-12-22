import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseCurve } from "../human-action/poseCurve";
import type { IGaitContact } from "../human-gait/IGaitContact";
import type { IStanceReference } from "../human-gait/IStanceReference";
import type { IStanceSole } from "../human-gait/IStanceSole";
import { planFootwork } from "../human-gait/planFootwork";
import { prepareGuide } from "../human-gait/prepareGuide";
import { prepareStanceReference } from "../human-gait/prepareStanceReference";
import { motionFailure } from "../motion/motionFailure";
import type { IStanceMeasure } from "./IStanceMeasure";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import { measureStance } from "./measureStance";
import { supportSocket } from "./supportSocket";
import { supportSwing } from "./supportSwing";
import { trackStance } from "./trackStance";

type Swing = NonNullable<ReturnType<typeof supportSwing>>;

/** Plant one foot on a surface, rock and turn it about the point it bears on, and let it go. */
export function prepareFootPlant(
  input: ISupportInput, props: Extract<IHumanAction.Part, { type: "footPlant" }>["props"],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, rig, bones, root, times } = input;
  const { performer, action, interval } = row;
  const { side, target, turns = [], press, track, freedom, fall, point = "sole" } = props;
  const body = `${side}Foot` as const;
  function fail(field: string, reason: string, kind: string = "parameter"): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> {
    return motionFailure("motion.footPlant", kind, action, "a measured bearing on the action clock", reason, ["props", field]);
  }
  const start: number | undefined = times.get(props.start), end: number | undefined = times.get(props.end);
  if (start === undefined || end === undefined || start < interval.start || start >= end || end > input.end)
    return fail("start", "The plant needs a positive window.", "timing");
  if (press || freedom || track === "live" || fall)
    return fail("target", "This contact needs a live or compliant support law.", "service");
  const measure: IStanceMeasure | undefined = measureStance(input);
  const socket: IAutoMovieRigidTransform | undefined = supportSocket(rig, bones, body, point + (side === "left" ? "Left" : "Right"));
  if (!measure || !socket) return fail("side", "Both legs and soles must be measured.", "reference");
  const surface = target && input.station(target);
  if (target && !surface) return fail("target", "Missing bearing frame.", "reference");
  function borne(part: Reader.IContact["part"]): Reader.IContact["support"] {
    return input.entry.find((contact: Reader.IContact): boolean => contact.part === part)?.support
      ?? { kind: "ground", height: root.position.y };
  }

  const { entry } = measure;
  const contact: IAutoMovieVector3 = socket.position;
  const initial: IAutoMovieRigidTransform = Rigid.prepareCompose(entry.feet[side])(measure.feet[side].ankle);
  const pivot: IAutoMovieVector3 = surface?.frame.position ?? Rigid.preparePoint(initial)(contact);
  const rotation: IAutoMovieQuaternion = surface ? Q.multiply(Q.multiply(surface.frame.rotation, { x: 0, y: 0, z: 1, w: 0 }),
    Q.inverse(socket.rotation)) : initial.rotation;
  const base: IAutoMovieRigidTransform = { rotation, position: V.subtract(pivot, Q.rotateVector(rotation, contact)) };
  const approach: Swing | undefined = interval.start < start ? supportSwing(initial, base, interval.start, start, 0) : undefined;
  const release: Swing | undefined = end < input.end ? supportSwing(base, initial, end, input.end, 0) : undefined;

  const keys: Map<number, { yaw: number; rise: number }> = new Map();
  let previous: number = start;
  for (const { time: name, rise = 0, yaw = 0 } of turns) {
    const second: number | undefined = times.get(name);
    if (second === undefined || second < previous || second > end || (second > start && !keys.size))
      return fail("turns", "A turn must begin at the plant and go on in order.", "timing");
    keys.set(second, { yaw, rise });
    previous = second;
  }
  function angles(field: "yaw" | "rise", sign: number): ReturnType<typeof poseCurve> | undefined {
    return keys.size ? poseCurve([...keys].map(([second, value]) => ({ second, value: sign * value[field], stop: true }))) : undefined;
  }
  const yaw: ReturnType<typeof angles> = angles("yaw", side === "left" ? 1 : -1);
  const pitch: ReturnType<typeof angles> = angles("rise", point === "heel" ? -1 : 1);
  const turn: (degrees: number) => IAutoMovieQuaternion = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const rock: (degrees: number) => IAutoMovieQuaternion = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  // Perry and Burnfield, Gait Analysis, 2nd ed., heel and forefoot rockers:
  // the bearing point is fixed and the ankle goes round it.
  function foot(second: number, limit?: "left" | "right"): IStanceSole {
    if (approach && second < start!) return { ankle: approach(second).frame, bears: false, slides: false, point: contact, toes: 0 };
    if (release && second > end!) return { ankle: release(second).frame, bears: false, slides: false, point: contact, toes: 0 };
    if (!yaw || !pitch) return { ankle: base, bears: true, slides: false, point: contact, toes: 0 };
    const left: boolean = limit === "left";
    const rise: number = pitch.at(second, left).value;
    const attitude: IAutoMovieQuaternion = Q.multiply(Q.multiply(rotation, turn(yaw.at(second, left).value)), rock(rise));
    return { ankle: { rotation: attitude, position: V.subtract(pivot, Q.rotateVector(attitude, contact)) },
      bears: true, slides: false, point: contact, toes: point === "heel" || point === "toe" ? 0 : Math.max(0, rise) };
  }

  const planned: ReturnType<typeof planFootwork> =
    planFootwork({ entry, body: measure.body, steps: [], seconds: input.end - interval.start });
  if (!planned.success) return planned;
  const still: IStanceReference = prepareStanceReference({ performer, entry, feet: measure.feet, plans: [{
    start: interval.start, plan: planned.value, guide: prepareGuide(planned.value.guide), action, lift: 0, film: (second: number): number | undefined =>
      second > 0 ? input.end : interval.start,
    support: ({ effector }: IGaitContact): Reader.IContact["support"] => borne(effector as Reader.IContact["part"]) }] });
  const own: Reader.IContact = { performer, action, part: body, start, end, counterpart: null, kind: turns.length ? "pivot" : "plant",
    socket: { type: "point", point: contact }, support: surface?.support ?? borne(body) };
  const reference: IStanceReference = {
    ...still, contacts: [...still.contacts.filter(({ part }: Reader.IContact): boolean => part !== body), own],
    foot: (leg: AutoMovieHumanSide, second: number, limit?: "left" | "right"): IStanceSole =>
      leg === side ? foot(second, limit) : still.foot(leg, second, limit),
  };
  return { success: true, value: trackStance({ input, measure, reference, footfalls: [], knots: [start, end, ...keys.keys()] }) };
}
