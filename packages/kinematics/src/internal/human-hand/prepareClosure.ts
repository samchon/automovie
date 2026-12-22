import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanHand as Hand,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { closeHand } from "../finger-closure/closeHand";
import type { IClosingHand } from "../finger-closure/IClosingHand";
import type { IClosingObstacle } from "../finger-closure/IClosingObstacle";
import type { IFingerJoining } from "../finger-closure/IFingerJoining";
import type { IHandClosure } from "../finger-closure/IHandClosure";
import type { IHumanAction } from "../human-action/IHumanAction";
import { poseKeys } from "../human-action/poseKeys";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { sameStructure } from "../human-goals/sameStructure";
import type { TraceEntry } from "../human-trace/TraceEntry";
import { motionFailure } from "../motion/motionFailure";
import { digitChains } from "./digitChains";
import { gripObstacle } from "./gripObstacle";
import { HAND_APERTURE_PEAK } from "./HAND_APERTURE_PEAK";
import { handPreset } from "./handPreset";
import { joinFingers } from "./joinFingers";
import { jointAngles } from "./jointAngles";
import type { prepareHandKeys } from "./prepareHandKeys";

type Angles = IAutoMovieMotionHumanPosture["joints"];

/**
 * Prepare an authored closing of a hand on a named thing.
 *
 * The fingers close once, where the hand is on the thing at the closing instant,
 * and stay as they are until the release. Before it the hand opens to the
 * aperture that the author gives, or to the open hand of the same grip, which it
 * passes again as it lets go.
 *
 * @param props.start When the fingers begin to move, in film seconds.
 * @param props.entered The joints with which the hand enters.
 * @param props.contacts The contacts of the hands, to which this adds the grip.
 * @param props.read A performer with the fingers prepared so far.
 * @param props.rests Whether the fingers of another hand rest at the closing instant.
 * @param props.closing A hand taken off its arm.
 * @param props.joining How another hand states that it joins its fingers on this instant.
 */
export function prepareClosure(props: {
  readonly context: IGoalContext;
  readonly row: Reader.IAction;
  readonly part: Extract<IHumanAction.Part, { type: "handClose" }>;
  readonly times: ReadonlyMap<string, number>;
  readonly start: number;
  readonly entered: readonly IAutoMovieJointPose[];
  readonly hand: IClosingHand;
  readonly contacts: Reader.IContact[];
  readonly read: TraceEntry;
  rests(performer: string, side: AutoMovieHumanSide, second: number): boolean;
  closing(performer: string, side: AutoMovieHumanSide): IClosingHand | null;
  joining(performer: string, side: AutoMovieHumanSide): Hand.Joining | undefined;
}):ReturnType<typeof prepareHandKeys> {
  const { context, row, part, times, start, entered, hand, contacts, read, rests } = props;
  const { performer, action } = row;
  const { side, target, open, end } = part.props;
  const close: number | undefined = times.get(part.props.start);
  const terminal: number | undefined = times.get("end");
  const release: number | undefined = end === undefined ? terminal : times.get(end);
  if (close === undefined || terminal === undefined || release === undefined || start > close ||
      ((part.approach ?? open) && start === close) || close > release || release > terminal || (part.approach && open))
    return motionFailure("motion.hand", "timing", action, "one ordered approach, grasp and release",
      "The closure has incompatible boundaries or apertures.", [action, side]);

  const instant: Reader.IInstant = { filmSecond: close, side: close === row.interval.end ? "left" : "right" };
  const owner = read(performer, instant);
  if (owner && "success" in owner) return owner;
  const bone = owner?.bones?.[Index[`${side}Hand`]];
  if (!owner || !bone) return motionFailure("motion.hand", "reference", performer,
    "a fitted wrist at closure", "The closing pose is unavailable.", [action, side]);
  const id: string = target.entity ?? performer;
  const rig = context.rigs.get(id);
  const prop = context.props.participants?.get(id);
  const site = prop?.affordances?.find((item) => item.id === target.site);
  const carrier: AutoMovieHumanoidBone | undefined = rig?.sites.get(target.site)?.bone;
  if (rig ? !carrier || (id === performer && carrier === `${side}Hand`) : !site && !prop?.points[target.site])
    return motionFailure("motion.hand", "reference", target.site, "a site apart from the closing hand",
      "The grasp target has no physical carrier.", [action, "target"]);
  const other = rig && id !== performer ? read(id, instant) : owner;
  if (other && "success" in other) return other;
  const thing: IClosingObstacle | null = gripObstacle({
    context, hand, performer, id, site: target.site, instant,
    wrist: Rigid.prepareCompose(owner.root)(Rigid.bone(bone)),
    read: () => other,
    rests: (partner, of) => rests(partner, of, close),
  });
  if (!thing) return motionFailure("motion.hand", "reach", target.site, "a solid within the reach of the fingers",
    "The hand closes on nothing at its place.", [action, "target"]);
  let joining: IFingerJoining | undefined;
  /** Whether the fingers of the joined hand still have to come. */
  let waiting: boolean = false;
  const { fingers } = part.props;
  if (fingers) {
    const of: AutoMovieHumanSide | undefined = carrier === "leftHand" ? "left" : carrier === "rightHand" ? "right" : undefined;
    const joined: IClosingHand | null = of ? props.closing(id, of) : null;
    if (!of || !joined || !other?.bones) return motionFailure("motion.hand", "reference", target.site, "the palm of another hand",
      "Only two hands join their fingers.", [action, "target"]);
    const answer = props.joining(id, of);
    if (answer && !sameStructure(answer, fingers)) return motionFailure("motion.hand", "conflict", answer.type,
      "one joining of the fingers for both hands", "The two hands state different joinings.", [action, "fingers"]);
    const leads = (performed: string, at: AutoMovieHumanSide): boolean =>
      fingers.type === "interlaced" && fingers.first.performer === performed && fingers.first.side === at;
    const first: boolean = leads(performer, side);
    if (fingers.type === "interlaced" && !first && !leads(id, of)) return motionFailure("motion.hand", "reference",
      fingers.first.performer, "one of the two joined hands", "The outermost index finger is on neither hand.", [action, "fingers", "first"]);
    const local = Rigid.prepareLocalPoint(Rigid.prepareCompose(owner.root)(Rigid.bone(bone)));
    const world = Rigid.preparePoint(other.root);
    const theirs = digitChains(of);
    const made = joinFingers(fingers, hand, joined, [theirs.index, theirs.middle, theirs.ring, theirs.little]
      .map(([knuckle]) => local(world(other.bones![Index[knuckle]]!.worldPosition))), first);
    if (!made.success) return { ...made, errors: made.errors.map((error) => ({ ...error, segments: [action, ...error.segments] })) };
    joining = made.value;
    waiting = !rests(id, of, close);
  }
  const closure: IHandClosure = closeHand(hand, part.props.grip ?? (fingers ? "power" : site?.grip ?? "power"), thing, joining);
  // The hand that closes first is met by the fingers of the other one.
  if (!waiting && Math.abs(closure.gap!) > Film.FILM_SITE) return motionFailure("motion.hand", "reach", closure.gap,
    "a grasp within site tolerance", closure.gap! < 0 ? "The fingers penetrate the target." : "The fingers cannot reach the target.",
    [action, side]);

  const chain = digitChains(side);
  const bones: readonly AutoMovieHumanoidBone[] = Object.values(chain).flat();
  const authored: Angles | undefined = part.approach?.joints ?? (open?.shape && handPreset(chain, open.shape));
  if (authored && Object.keys(authored).some((name) => !bones.some((item) => item === name)))
    return motionFailure("motion.hand", "reference", side, "only this hand's digits",
      "The aperture prescribes a different chain.", [action, side, "approach"]);
  for (const { links } of hand.digits.values()) for (const { bone: link, clamp } of links) {
    const angles = authored?.[link];
    if (!angles) continue;
    const [flexion, abduction, twist] = angles;
    const admitted: IAutoMovieJointPose = clamp({ bone: link, flexion, abduction, twist });
    if (admitted.flexion !== flexion || admitted.abduction !== abduction || admitted.twist !== twist)
      return motionFailure("motion.hand", "range", link, "an admissible digit aperture",
        "The aperture exceeds a joint limit.", [action, side, "approach", link]);
  }
  const closed: Angles = jointAngles(closure.closed);
  const aperture: Angles | undefined = authored ?? (open && jointAngles(closure.open));
  let peak: number = HAND_APERTURE_PEAK;
  if (aperture) {
    const defaults = row.defaults.filter((item) => item.key === "grip.preshapePeak");
    for (const { key, unit, value, source } of defaults) {
      if (unit !== "" || typeof value !== "number" || value <= 0 || value >= 1 || source.type === "provisional" ||
          !(source.type === "cited" ? source.citation : source.formula).trim() || value !== defaults[0]!.value)
        return motionFailure("motion.hand", "range", key, "one sourced fraction inside the approach",
          "The peak aperture is not defined unambiguously.", [action, side, key]);
      peak = value;
    }
  }

  const instants: Reader.IAnchor[] = [];
  const keys: IAutoMovieMotionHumanPartPoseKeys.IKey<string>[] = [];
  function key(filmSecond: number, joints: Angles): void {
    const time: string = String(instants.length);
    instants.push({ name: time, filmSecond });
    keys.push({ time, stop: true, posture: {
      root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, limbs: {}, joints,
    } });
  }
  if (start < close) key(start, {});
  if (aperture) key(start + (close - start) * peak, aperture);
  key(close, closed);
  if (release > close) key(release, closed);
  if (aperture && !authored && terminal > release) key(terminal - (terminal - release) * peak, aperture);
  if (terminal > release) key(terminal, {});
  const track = poseKeys({ instants }, { frame: "entry", channels: [`${side}Hand`], keys },
    owner.root, entered, bones, Sampling.prepareMinimumJerk());
  // Detect division overflow in digit rate computation.
  if (!track || [...track.rates.values()].some((rate) => Math.abs(rate) === Infinity))
    return motionFailure("motion.hand", "timing", action, "distinct representable digit keys",
      "The aperture or closure collapses on this clock.", [action, side]);
  if (close < row.interval.end) contacts.push({
    performer, action, counterpart: id, start: close, end: Math.min(row.interval.end, release),
    part: `${side}Hand`, kind: "grip", load: 0,
    support: carrier ? { kind: "person", subject: id, type: "bone", bone: carrier }
      : { kind: "prop", subject: id, point: target.site, carries: false },
  });
  // The hold has the same stopped pose at both ends, so one sample serves all of it.
  const held = track.read(close, false);
  return { success: true, value: { ...track, read: (time, left) =>
    close <= time && time <= release ? held : track.read(time, left) } };
}
