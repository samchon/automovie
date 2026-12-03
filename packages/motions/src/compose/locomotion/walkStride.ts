import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieMotionHumanWalkPace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { WalkPace } from "./WalkPace";
import type { IWalkStepFootAirborne } from "./walkStepFoot";

/*
 * A gait entered in stride: one entry foot standing and the other in the air (a
 * hurdler's trail leg over the bar, the lead foot landed). The foot in the air
 * bears nothing, so it steps first, its swing leaving from where it is with the
 * velocity it entered with, and it lands one period after the standing foot's
 * stance began, as the next footfall of a gait in progress does; it stands on
 * no opening stance. How long the standing foot has stood is read from where
 * the pelvis is over it: a cruising footprint lies `front` periods of stride
 * ahead of the pelvis at its heel strike, and the pelvis has since closed on it
 * at the entry's speed. A stance met at rest has stood none, and none stands
 * longer than a cruising stance or a period, by which the foot in the air would
 * have landed.
 */

/*
 * The outgoing flight's next ground plant on the new local clock.
 */
export interface IWalkStrideFlight {
  /*
   * The first side to land.
   */
  side: AutoMovieHumanSide;

  /*
   * Seconds from the cut to that landing.
   */
  remaining: number;

  /*
   * The predecessor's next footfall frame and its contact offset.
   */
  landing?: IAutoMovieMotionHumanWalkFoot.IFoot & {
    contact?: IAutoMovieVector3;
  };
}

/*
 * What `airborne` reads of an entry: whether each foot is planted.
 */
export interface IWalkStrideFeet {
  /*
   * The entry's feet.
   */
  feet: Record<
    AutoMovieHumanSide,
    Pick<IAutoMovieMotionHumanEntryState.IFoot, "planted">
  >;
}

/*
 * Find the incoming gait's first ground plant in the displayed outgoing
 * contact schedule. A double-unplanted non-gait pose has no gait landmark.
 */
export function walkStrideFlight(
  entry: IAutoMovieMotionHumanEntryState,
): IWalkStrideFlight | undefined {
  const from: IAutoMovieMotionHumanEntryState.IFrom | undefined = entry.from;
  if (
    from?.family !== "run" ||
    entry.feet.left.planted ||
    entry.feet.right.planted
  )
    return undefined;
  let next: IAutoMovieMotionHumanPreparedContact | undefined;
  for (const contact of from.motion.contacts)
    if (
      contact.kind === "plant" &&
      contact.support.kind === "ground" &&
      (contact.part === "leftFoot" || contact.part === "rightFoot") &&
      contact.start > from.share &&
      (next === undefined || contact.start < next.start)
    )
      next = contact;
  if (next === undefined) return undefined;
  const base: IAutoMovieMotionHumanPreparedPosture | undefined =
    from.motion.tracks.find(
      (track): track is IAutoMovieMotionHumanPreparedPosture =>
        track.type === "posture" && track.slot === 0,
    );
  if (base === undefined) return undefined;
  const side: AutoMovieHumanSide =
    next.part === "leftFoot" ? "left" : "right";
  const leg: AutoMovieHumanLimb = side === "left" ? "leftLeg" : "rightLeg";
  const posture: IAutoMovieMotionHumanPosture = base.read(
    next.start * from.motion.end,
  );
  const planted: IAutoMovieHumanLimbGoal | undefined = posture.limbs[leg];
  return {
    side,
    remaining: (next.start - from.share) * from.motion.end,
    ...(planted?.rotation === undefined
      ? {}
      : {
          landing: {
            placement: { ankle: planted.point, rotation: planted.rotation },
            toes: toesOf(posture, side),
            ...(planted.contact === undefined
              ? {}
              : { contact: planted.contact }),
          },
        }),
  };
}

/*
 * The foot in the air of an entry in stride.
 * Parameter entry: Whether each entry foot is planted.
 * Returns: The side, or undefined when both feet stand or neither does.
 */
export function walkStrideAirborne(entry: IWalkStrideFeet): AutoMovieHumanSide | undefined {
  return entry.feet.left.planted === entry.feet.right.planted
    ? undefined
    : entry.feet.left.planted
      ? "right"
      : "left";
}

/*
 * The gait's timing, in stride where a foot is in the air.
 * Parameter props: The pace's inputs, without the stood time.
 * Parameter longest: The longest step, metres.
 * Parameter entry: The entry state.
 * Parameter way: The way's opening direction, a horizontal unit vector, or
 * undefined for no way.
 * Returns: The timing.
 */
export function walkStridePace(
  props: IAutoMovieMotionHumanWalkPace.IProps,
  longest: number,
  entry: IAutoMovieMotionHumanEntryState,
  way: IAutoMovieVector3 | undefined,
  flight?: IWalkStrideFlight,
): WalkPace {
  if (flight !== undefined)
    return WalkPace.fit({ ...props, firstPlant: flight.remaining }, longest);
  const flying: AutoMovieHumanSide | undefined = walkStrideAirborne(entry);
  if (flying === undefined) return WalkPace.fit(props, longest);
  const opening: WalkPace = WalkPace.fit({ ...props, stride: 0 }, longest);
  const speed: number = props.entrySpeed ?? 0;
  if (speed <= 0 || way === undefined) return opening;
  const standing: IAutoMovieVector3 =
    entry.feet[flying === "left" ? "right" : "left"].ankle;
  const ahead: number =
    (standing.x - entry.posture.root.x) * way.x +
    (standing.z - entry.posture.root.z) * way.z;
  const T: number = opening.period;
  const stood: number = Math.min(
    2 * T - opening.swing,
    T,
    Math.max(0, (opening.front * opening.stride - ahead) / speed),
  );
  return WalkPace.fit({ ...props, stride: stood }, longest);
}

/*
 * The foot in the air as it entered, for its first swing.
 * Parameter entry: The entry state.
 * Parameter doubleFlight: Whether both feet entered in the air.
 * Returns: A foot's placement, toes and velocity, or undefined for a standing
 * foot.
 */
export function prepareWalkStrideFlying(
  entry: IAutoMovieMotionHumanEntryState,
  doubleFlight: boolean,
): (side: AutoMovieHumanSide) => IWalkStepFootAirborne | undefined {
  const airborne: AutoMovieHumanSide | undefined = walkStrideAirborne(entry);
  return (side: AutoMovieHumanSide): IWalkStepFootAirborne | undefined => {
    if (!doubleFlight && side !== airborne) return undefined;
    const { ankle, rotation, velocity }: IAutoMovieMotionHumanEntryState.IFoot =
      entry.feet[side];
    return {
      foot: {
        placement: { ankle: { ...ankle }, rotation: { ...rotation } },
        toes: toesOf(entry.posture, side),
      },
      velocity: { ...velocity },
    };
  };
}

/*
 * A foot's toe flexion in a posture, degrees.
 */
function toesOf(
  { joints }: Pick<IAutoMovieMotionHumanPosture, "joints">,
  side: AutoMovieHumanSide,
): number {
  return (side === "left" ? joints.leftToes : joints.rightToes)?.[0] ?? 0;
}
