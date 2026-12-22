import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { gripFrame } from "../human-custody/gripFrame";
import type { ICustodyAction } from "../human-custody/ICustodyAction";
import type { IHold } from "../human-custody/IHold";
import { regripEntered } from "../human-custody/regripEntered";
import type { IDriveModel } from "../human-drive/IDriveModel";
import { motionFailure } from "../motion/motionFailure";
import { prepareRodBend } from "./prepareRodBend";

/**
 * Bend a held rod between its planted tip and the hand that holds its other end.
 *
 * The hand goes where the body takes it. Its distance from the plant alone gives
 * the shape of the rod, and the rod turns about the hand until its tip is on the
 * plant. After the bend the hand carries the rod in the shape that it had last.
 *
 * @param scene.hold The hold on the rod.
 * @param scene.model The joints and affordances of the rod.
 * @returns The degrees of the rod's hinges at any film second.
 */
export function prepareCustodyBend(
  context: ICustodyAction,
  request: Extract<IHumanAction.Part, { type: "custodyBend" }>["props"],
  scene: {
    readonly hold: IHold | undefined;
    readonly model: Pick<IDriveModel, "joints" | "affordances"> | undefined;
  },
): IAutoMovieResult<(second: number) => Readonly<Record<string, number>>, IAutoMovieCompilerFinding, null> {
  const { row, times, rigs, base } = context;
  const { performer, action, interval } = row;
  const { prop, plant, side } = request;
  const { hold, model } = scene;
  const start: number | undefined = times.get(request.start);
  const end: number | undefined = times.get(request.end);
  if (start === undefined || end === undefined || start < interval.start || start >= end || end > interval.end)
    return motionFailure("motion.bend", "timing", prop, "a start before the end of the bend, both within the action",
      "The clock of the bend is incomplete or reversed.");
  const grips = hold?.grips.filter((grip) => grip.start < end && grip.end > start) ?? [];
  const lead = grips[0];
  if (!hold || hold.performer !== performer || !lead || lead !== hold.grips[0] || lead.side !== side ||
      lead.start > start || lead.end < end)
    return motionFailure("motion.bend", "reference", prop, "the top hand on the pole throughout the bend",
      "The named hand does not carry the pole.", ["side"]);
  if (grips.length > 1) return motionFailure("motion.bend", "service", prop, "one hand on the bending pole",
    "Below the top hand the pole turns away from under another one.", ["prop"]);
  if (context.moving(plant)) return motionFailure("motion.bend", "service", plant.type, "a plant that stands still",
    "The tip stays where it was planted.", ["plant"]);
  const previous = hold.paths.at(-1);
  if (previous && previous.stop > start) return motionFailure("motion.bend", "timing", prop,
    "a pole that no other law moves any more", "The bend overlaps an earlier move of the pole.", ["start"]);

  const tip = model?.affordances.find(({ id }) => id === "tip");
  const grip: Vector | undefined = context.props.sites.get(prop)?.get(lead.site)?.position;
  if (!model || !tip || !grip) return motionFailure("motion.bend", "reference", prop, "a pole with a tip and joints",
    "The held prop has no measured tip to plant.", ["prop"]);
  const bend = prepareRodBend({ joints: model.joints, rides: tip.rides, tip: tip.frame.translation, grip });
  if (!bend.success) return bend;
  const rod = bend.value;

  const opening: Reader.ISubject | undefined = base(performer, { filmSecond: start });
  const closing: Reader.ISubject | undefined = base(performer, { filmSecond: end, side: "left" });
  /** The pole as the hand would carry it by itself. */
  const carried = (second: number, owner: Reader.ISubject): Frame | null => {
    if (previous) return previous.at(second, owner);
    const hand: Frame | null = gripFrame(rigs, owner, side);
    return hand && Rigid.prepareParent(hold.grips[0]!.local)(hand);
  };
  const entered: Frame | null | undefined = opening && carried(start, opening);
  if (!opening || !closing || !entered) return motionFailure("motion.bend", "reference", performer,
    "a posed performer from the start to the end", "The hand has no place to hold the pole at.");
  const planted = context.resolve(plant, entered, prop, opening, start);
  if (!planted.success) return planted;
  const foot: Vector = planted.value.position;

  /** The unit vector from the hand to the middle of the rod for side 1, seen from above. */
  const bow: Vector = Q.rotateVector(aimed(entered, 1).rotation, rod.bow);
  const hand: Vector = Rigid.preparePoint(entered)(grip);
  const away: Vector = V.subtract(V.prepareLerp(hand, foot)(0.5), opening.root.position);
  // A rod that may bend either way bends away from the body that hangs on it.
  const way: 1 | -1 = rod.sides.length === 1 ? rod.sides[0]!
    : bow.x * away.x + bow.z * away.z >= 0 ? 1 : -1;

  /** The pole with its tip on the plant and the hand where it is carried. */
  function aimed(from: Frame, turned: 1 | -1): Frame & { readonly travels: Readonly<Record<string, number>> } {
    const held: Vector = Rigid.preparePoint(from)(grip!);
    const line: Vector = V.subtract(foot, held);
    const shape = rod.at(V.length(line), turned);
    const rotation: Rotation = Q.multiply(
      Rotations.shortestArcBetween(Q.rotateVector(from.rotation, shape.tip), line), from.rotation);
    return { rotation, position: V.subtract(held, Q.rotateVector(rotation, grip!)), travels: shape.travels };
  }

  const marks: readonly number[] = [start,
    ...row.instants.map(({ filmSecond }) => filmSecond).filter((second) => second > start && second < end), end];
  for (const second of marks) {
    const owner: Reader.ISubject | undefined = second === start ? opening : second === end ? closing
      : base(performer, { filmSecond: second });
    const at: Frame | null | undefined = owner && carried(second, owner);
    const chord: number | null = at ? V.distance(Rigid.preparePoint(at)(grip), foot) : null;
    if (chord !== null && (chord > rod.longest + Film.FILM_SITE || chord < rod.shortest - Film.FILM_SITE))
      return motionFailure("motion.bend", "infeasible", chord,
        `${rod.shortest} to ${rod.longest} metres from the top hand to the plant at ${second} s`,
        "The hinges of the pole do not close or open that far.", ["plant"]);
  }

  if (!previous) {
    const { position, rotation } = aimed(entered, way);
    const regripped = regripEntered(context, hold, opening, [{ time: start, pose: { position, rotation } }]);
    if (!regripped.success) return regripped;
  }
  const bent = (second: number, owner: Reader.ISubject): ReturnType<typeof aimed> =>
    aimed(carried(second, owner) ?? entered, way);
  const last: ReturnType<typeof aimed> = bent(end, closing);
  const free: Frame = Rigid.prepareRelative(closing.root)(last);
  hold.paths.push({ action, start, stop: end, kept: [{ start, end }], at(second, owner) {
    if (second > end) return Rigid.prepareCompose(owner.root)(free);
    const { position, rotation } = bent(second, owner);
    return { position, rotation };
  } });
  hold.requiredUntil = Math.max(hold.requiredUntil, end);

  const straight: Readonly<Record<string, number>> = Object.fromEntries(Object.keys(last.travels).map((id) => [id, 0]));
  return { success: true, value(second) {
    if (second < start) return straight;
    const owner: Reader.ISubject | undefined = second < end ? base(performer, { filmSecond: second }) : undefined;
    return owner ? bent(second, owner).travels : last.travels;
  } };
}
