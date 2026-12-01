import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { putDownTargetTrack } from "./putDownTargetTrack";
import { putDownTargetSocketFrame } from "./putDownTargetSocketFrame";
import { putDownTargetWorldSocket } from "./putDownTargetWorldSocket";
import { putDownTargetRequireRigid } from "./putDownTargetRequireRigid";
import type { IPutDownTargetTrack } from "./IPutDownTargetTrack";

/*
 * Admit horizontal translation of a directly placed rigid receiver. The
 * displayed socket is checked at intervals of at most 1/120 s, including when
 * it rides an authored track through initial prop mounts. Fixed sockets keep
 * their original placement path.
 * Parameter context: The placement and its film-clock prop readers.
 * Parameter duration: Full placement duration, in seconds.
 * Parameter aperture: The optional registered insertion path.
 * Returns: The displacement from entry as a function of local seconds, or
 * undefined for fixed destinations.
 * When motion leaves the admitted path or the
 * displayed socket lacks a rigid authored carrier.
 */
export function putDownTargetTranslation(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
  duration: number,
  aperture: IAutoMovieVector3 | undefined,
): ((seconds: number) => IAutoMovieVector3) | undefined {
  const onto: IAutoMovieMotionHumanPutDown.IParams["onto"] =
    context.params.onto;
  if (onto === undefined) return undefined;
  const receiver: IAutoMovieMotionHumanPropReader = context.prop(onto.prop);
  const carrier: IPutDownTargetTrack | undefined = putDownTargetTrack(context, onto.prop);
  // Bound after narrowing: the hoisted `at` below reads it.
  const socket: string = onto.point;
  function at(seconds: number): IAutoMovieRigidTransform {
    return putDownTargetWorldSocket(receiver, socket, context.start + seconds);
  }
  const entry: IAutoMovieRigidTransform = at(0);
  const end: IAutoMovieRigidTransform = at(duration);
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(end.position, entry.position),
    1 / duration,
  );
  const samples: number = Math.ceil(duration * 120);
  function samePosition(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
    return (
      AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(a, b)) <=
      1e-6
    );
  }
  const carrierEntry: IAutoMovieRigidTransform | undefined =
    carrier?.reader.frame(context.start);
  let moving: boolean = false;
  let followsCarrier: boolean = true;
  for (let index: number = 0; index <= samples; ++index) {
    const time: number = (index / samples) * duration;
    const frame: IAutoMovieRigidTransform = at(time);
    const expected: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      entry.position,
      AutoMovieEngineVector3.scale(velocity, time),
    );
    moving ||= !samePosition(frame.position, entry.position);
    if (
      Math.abs(frame.position.y - entry.position.y) > 1e-6 ||
      !samePosition(frame.position, expected) ||
      AutoMovieEngineQuaternion.angle(entry.rotation, frame.rotation) > 1e-6
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "onto",
        value: onto.prop,
        reason: `the receiving socket leaves its horizontal constant-velocity track at ${context.start + time} s`,
        fix: "give the receiver a fixed rotation and a constant horizontal velocity throughout the placement",
      });

    // Compare the displayed socket with its declared carrier's translation.
    // A hand or articulation taking over the socket cannot borrow that track.
    if (carrier !== undefined && carrierEntry !== undefined) {
      const seconds: number = context.start + time;
      const carried: IAutoMovieRigidTransform = carrier.reader.frame(seconds);
      putDownTargetRequireRigid(carried, carrier.reader.prop.subject, seconds);
      for (const { parent, point } of carrier.mounts)
        putDownTargetSocketFrame(parent, point, seconds);
      followsCarrier &&=
        samePosition(
          AutoMovieEngineVector3.subtract(
            carried.position,
            carrierEntry.position,
          ),
          AutoMovieEngineVector3.subtract(frame.position, entry.position),
        ) &&
        AutoMovieEngineQuaternion.angle(
          carrierEntry.rotation,
          carried.rotation,
        ) <= 1e-6;
    }
  }
  if (!moving) return undefined;
  if (
    aperture !== undefined ||
    carrier === undefined ||
    !followsCarrier ||
    context.entry.holds.left === onto.prop ||
    context.entry.holds.right === onto.prop ||
    receiver.prop.soft !== undefined ||
    (receiver.prop.hasArticulations ?? receiver.prop.articulate !== undefined)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "onto",
      value: onto.prop,
      reason:
        "the moving socket requires direct placement on a rigid receiver carried by an authored track",
      fix: "use a rigid tracked receiver for direct placement, or keep the socket static until withdrawal",
    });
  return (seconds: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.scale(velocity, seconds);
}
