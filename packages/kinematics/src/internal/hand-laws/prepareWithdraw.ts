import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyMount } from "../body-solve/IBodyMount";
import type { IHumanAction } from "../human-action/IHumanAction";
import { gripFrame } from "../human-custody/gripFrame";
import { gripFreedom } from "../human-custody/gripFreedom";
import { gripMount } from "../human-custody/gripMount";
import type { ICustodyAction } from "../human-custody/ICustodyAction";
import type { IGripWindow } from "../human-custody/IGripWindow";
import type { IHold } from "../human-custody/IHold";
import { motionFailure } from "../motion/motionFailure";
import { carrierMount } from "./carrierMount";
import { leastPull } from "./leastPull";
import { stretchedReach } from "./stretchedReach";

const { share } = Sampling.prepareMinimumJerk();

/**
 * Draw a held prop out of its carrier along the line from its seat to the opening.
 *
 * The hand that took the prop in its seat keeps it. Until the opening the prop is
 * on the carrier's line at every instant, one movement from rest to rest, so only
 * its way along the line changes while it is guided. The whole body finds how the
 * hand follows. Afterwards the hand carries it.
 *
 * With a pull, the other hand draws the worn carrier back by its throat on the same
 * clock, and then hangs it again on the bone that it is worn on.
 *
 * @param scene.hold The hold on the drawn prop.
 * @param scene.guided The hold on the carrier, where a hand has it.
 * @param scene.attached The world frame of a prop by its attachment, for one that no hand holds.
 * @returns How the carrier is worn from the end of a pull, null without one.
 */
export function prepareWithdraw(
  context: ICustodyAction,
  request: Extract<IHumanAction.Part, { type: "withdraw" }>["props"],
  scene: {
    readonly hold: IHold | undefined;
    readonly guided: IHold | undefined;
    readonly custody: readonly Reader.ICustody[];
    readonly terminal: number;
    attached(id: string, second: number): Frame | undefined;
  },
): IAutoMovieResult<Reader.ICustody | null, IAutoMovieCompilerFinding, null> {
  const { row, times, props, rigs, arms, base } = context;
  const { performer, action, interval } = row;
  const { prop, from, pull } = request;
  const { hold, guided, custody, terminal } = scene;
  const start: number | undefined = times.get(request.start);
  const end: number | undefined = times.get(request.end);
  if (start === undefined || end === undefined || start < interval.start || start >= end)
    return motionFailure("motion.withdraw", "timing", prop, "a start before the end of the draw",
      "The drawing clock is incomplete or reversed.");
  const sites = props.sites.get(from.prop);
  const seat: Frame | undefined = sites?.get(from.point);
  const mouth: Frame | undefined = sites?.get(from.aperture);
  if (!seat || !mouth || from.prop === prop) return motionFailure("motion.withdraw", "reference", from.prop,
    "a separate carrier with a seat and an opening", "The carrier has no line to draw along.", ["from"]);
  const way: Vector = V.subtract(mouth.position, seat.position);
  const length: number = V.length(way);
  if (length === 0 || Q.angle(seat.rotation, mouth.rotation) > Film.FILM_SITE_ATTITUDE * Q.DEG2RAD)
    return motionFailure("motion.withdraw", "affordance", from.aperture, "an opening apart from the seat, in one attitude with it",
      "A guide does not turn what it guides.", ["from", "aperture"]);
  const line: Vector = V.scale(way, 1 / length);
  const lead: IGripWindow | undefined = hold?.grips.find((grip) => (!request.hand || grip.side === request.hand) &&
    grip.start <= start && start <= grip.end);
  if (!hold || !lead || hold.performer !== performer) return motionFailure("motion.withdraw", "reference", prop,
    "the drawing hand on the seated prop", "The hand has not taken what it is to draw.", ["prop"]);
  if (end > interval.end) return motionFailure("motion.withdraw", "timing",
    length * (1 - share((interval.end - start) / (end - start))), "metres of the line left at the end of the action, 0 at most",
    "The action ends while the carrier still guides the prop.", ["end"]);

  const opening: Reader.ISubject | undefined = base(performer, { filmSecond: start });
  const closing: Reader.ISubject | undefined = base(performer, { filmSecond: end, side: "left" });
  if (!opening || !closing) return motionFailure("motion.withdraw", "reference", performer,
    "a posed performer from the start to the end", "The body has no posture to draw from.");
  /** The carrier as its last law left it. */
  const course = guided?.paths.at(-1);
  const carried = (second: number, owner: Reader.ISubject): Frame | null | undefined => {
    if (!guided) return scene.attached(from.prop, second);
    const holder = guided.performer === performer ? owner : base(guided.performer, { filmSecond: second });
    if (!holder || course) return holder && course?.at(second, holder);
    const hand: Frame | null = gripFrame(rigs, holder, guided.grips[0]!.side);
    return hand && Rigid.prepareParent(guided.grips[0]!.local)(hand);
  };
  const worn = props.declarations.find(({ id }) => id === from.prop)?.worn;
  const other: AutoMovieHumanSide = lead.side === "left" ? "right" : "left";
  const throat: IGripWindow | undefined = pull && guided?.grips.find((grip) =>
    grip.side === other && grip.site === pull.handle && grip.start <= start && start <= grip.end);
  if (pull && (!guided || !throat || guided.performer !== performer || guided.grips.length > 1 || worn?.subject !== performer))
    return motionFailure("motion.withdraw", "reference", pull.handle, "the other hand alone on the throat of a carrier that the performer wears",
      "The carrier has no hand to draw it back, or no place to hang again.", ["pull", "handle"]);
  const on: IBodyMount | null = pull && worn ? { performer, bone: worn.bone }
    : guided ? gripMount(guided.performer, from.prop, guided.grips[0]!) : carrierMount(custody, from.prop, start);
  /** The bone that the carrier hangs from, in the world. */
  const hanger = (second: number, owner: Reader.ISubject): Frame | null => {
    const bearer = on && on.performer !== performer ? base(on.performer, { filmSecond: second }) : owner;
    const bone = on && bearer?.bones?.[Index[on.bone]];
    return bone ? Rigid.prepareCompose(bearer!.root)(Rigid.bone(bone)) : null;
  };
  const entered: Frame | null | undefined = carried(start, opening);
  const bone: Frame | null = hanger(start, opening);
  if (!entered || (on && !bone)) return motionFailure("motion.withdraw", "reference", from.prop,
    "a carrier with a place in the world", "The line cannot be read.", ["from", "prop"]);
  /** The carrier on the bone. */
  const hung: Frame = bone ? Rigid.prepareRelative(bone)(entered) : entered;
  /** The carrier before any pull. One in a hand goes where its last law takes it. */
  const resting = (second: number, owner: Reader.ISubject): Frame => {
    const hanging: Frame | null = guided && !pull ? null : hanger(second, owner);
    return hanging ? Rigid.prepareCompose(hanging)(hung) : carried(second, owner) ?? entered;
  };

  // The prop rests in its seat from the moment that the last law on it has ended.
  const previous = hold.paths.at(-1);
  const since: number = previous?.stop ?? start;
  if (since > start) return motionFailure("motion.withdraw", "timing", prop, "a prop that no other law moves any more",
    "The draw overlaps an earlier move of the prop.", ["start"]);
  const taker: Reader.ISubject | undefined = previous && base(performer, { filmSecond: since });
  const taken: Frame | null | undefined = taker && previous?.at(since, taker);
  if (taken) {
    const seated: Frame = Rigid.prepareCompose(resting(since, taker!))(seat);
    const apart: number = V.distance(taken.position, seated.position);
    if (apart > Film.FILM_SITE) return motionFailure("motion.withdraw", "conflict", apart,
      "the prop in its seat, within " + Film.FILM_SITE + " m", "What is to be drawn is not in its carrier.", ["from", "point"]);
  }

  let drawn: ReturnType<typeof leastPull> = { back: 0, angle: 0, axis: line };
  // A carrier hangs from the affordance that it is worn by, or else from its origin.
  const anchor: string | undefined = props.participants?.get(from.prop)?.worn?.anchor;
  const hang: Vector = (anchor === undefined ? undefined : sites!.get(anchor)?.position) ?? V.create(0, 0, 0);
  if (pull) {
    const rig = rigs.get(performer);
    const reach: number | null = rig ? stretchedReach(rig, closing, lead.side) : null;
    const shoulder = closing.bones?.[Index[`${lead.side}UpperArm`]];
    const socket = rig?.sites.get(lead.side === "left" ? "gripLeft" : "gripRight")?.frame;
    if (reach === null || !shoulder || !socket) return motionFailure("motion.withdraw", "reference", performer,
      "a posed arm on the drawing side", "The pull has no arm to bring the prop to.", ["pull"]);
    const wrist: Frame = Rigid.prepareParent(socket)(Rigid.prepareCompose(mouth)(lead.local));
    drawn = leastPull({ wrist: wrist.position, hang, line, length, reach,
      shoulder: Rigid.prepareLocalPoint(resting(end, closing))(Rigid.preparePoint(closing.root)(shoulder.worldPosition)) });
  }
  const turn = Q.prepareAxisAngle(drawn.axis);
  /** How far the draw is at a film second, 0 in the seat and 1 at the opening. */
  const drawing = (second: number): number => share(Math.min(1, Math.max(0, (second - start) / (end - start))));
  /** Where a pull has brought the carrier, in the frame that it hung in. */
  const pulled = (u: number): Frame => {
    const rotation = turn(drawn.angle * u);
    return { rotation, position: V.add(hang,
      Q.rotateVector(rotation, V.subtract(V.scale(line, -drawn.back * u), hang))) };
  };
  const carrierAt = (second: number, owner: Reader.ISubject): Frame => pull
    ? Rigid.prepareCompose(resting(second, owner))(pulled(drawing(second))) : resting(second, owner);
  const propAt = (second: number, owner: Reader.ISubject): Frame => {
    const u: number = drawing(second);
    return Rigid.prepareCompose(carrierAt(second, owner))({
      position: V.addScaled(seat.position, line, length * u), rotation: Q.prepareSlerp(seat.rotation, mouth.rotation)(u) });
  };
  const free: Frame = Rigid.prepareRelative(closing.root)(propAt(end, closing));
  // While it only rests there, the path belongs to the action that took the prop.
  if (previous && since < start) hold.paths.push({ action: previous.action, start: since, stop: start,
    kept: [{ start: since, end: start }], on: on ?? undefined, at: propAt });
  hold.paths.push({ action, start, stop: end, kept: [{ start, end }], on: on ?? undefined,
    at: (second, owner) => second > end ? Rigid.prepareCompose(owner.root)(free) : propAt(second, owner) });
  hold.requiredUntil = Math.max(hold.requiredUntil, end);
  if (!pull || !guided || !throat || !worn) return { success: true, value: null };

  guided.paths.push({ action, start, stop: end, kept: [{ start, end }], on: on ?? undefined, at: carrierAt });
  if (interval.end > end) {
    // The hand lets go of the throat and comes home.
    const left = (second: number): number => 1 - share((second - end) / (interval.end - end));
    arms.push({ performer, side: other, action, start: end, end: interval.end, kept: [{ start: end, end }],
      terms: ({ filmSecond }) => ({ free: gripFreedom(performer, from.prop, throat, left(filmSecond)), span: null,
        on: filmSecond === end ? on : null }),
      at({ filmSecond }, owner) {
        const home: Frame | null = gripFrame(rigs, owner, other);
        const held: Frame = Rigid.prepareCompose(carrierAt(end, owner))(throat.local);
        const u: number = left(filmSecond);
        return home && { position: V.prepareLerp(home.position, held.position)(u),
          rotation: Q.prepareSlerp(home.rotation, held.rotation)(u) };
      } });
  }
  return { success: true, value: { prop: from.prop, carrier: performer, site: worn.bone, bone: worn.bone, moving: false,
    interval: { start: end, end: terminal }, frame: Rigid.prepareCompose(hung)(pulled(1)) } };
}
