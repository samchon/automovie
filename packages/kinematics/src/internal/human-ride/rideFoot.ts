import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryHumanoidRomOperations as Rom,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieMotionFrameTargetSite as Site,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { DriveStation } from "../human-drive/DriveStation";
import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { footBend } from "../human-support/footBend";
import { pitchFoot } from "../human-support/pitchFoot";
import { supportSocket } from "../human-support/supportSocket";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { pedalTerms } from "./pedalTerms";

interface IProps {
  readonly context: IGoalContext;
  readonly row: Reader.IAction;
  /** The rider as the span begins. */
  readonly owner: Reader.ISubject;
  readonly rig: IRig;
  readonly side: AutoMovieHumanSide;
  /** The measured point of the foot that bears. */
  readonly name: string;
  /** A named pedal, peg, stirrup or stretcher. Without one the foot keeps its place on `deck` or on the ground. */
  readonly target?: Site;
  readonly deck?: DriveStation;
  readonly support: Reader.IContact["support"];
  readonly posture: "seat" | "astride" | "stand";
  readonly counterpart: string | null;
  readonly contacts: Reader.IContact[];
  readonly goals: IGoalTrack[];
}

/**
 * Keep one foot of a rider on what bears it for a whole span.
 *
 * The sole lies in the surface with the heading that it entered with. A foot
 * without a named place keeps the place under it, and everything moves with the
 * station.
 */
export function rideFoot(props: IProps): Result<null, Finding, null> {
  const { context, row, owner, rig, side, name, target, deck, support, posture, counterpart, contacts, goals } = props;
  const { performer, action, interval: { start, end } } = row;
  const part = `${side}Foot` as const;
  const hip = Index[`${side}UpperLeg`], knee = Index[`${side}LowerLeg`];
  const fail = (expected: string, reason: string) => motionFailure("motion.ride", "reference", name, expected, reason, [action, side]);
  const bones = owner.bones;
  const ankle = bones?.[Index[part]], top = bones?.[hip], fold = bones?.[knee];
  const socket = bones && supportSocket(rig, bones, part, name);
  if (!ankle || !top || !fold || !socket) return fail("a posed leg and its measured contact socket", "The rider has no foot attachment.");
  const ground: Frame | undefined = support.kind === "ground"
    ? support.frame ?? { position: { x: 0, y: support.height ?? 0, z: 0 }, rotation: Q.identity() } : undefined;
  function station(instant: Reader.IInstant): Frame | undefined {
    if (!target) return deck ? deck(instant)?.root : ground;
    const live = goalFrame(context, target, instant, owner);
    return live.success ? live.value : undefined;
  }
  const placed = station({ filmSecond: start, side: "right" });
  if (!placed) return fail("a placed surface under the foot", "The surface has no frame at the start of the ride.");
  const entry: Frame = Rigid.prepareCompose(owner.root)(Rigid.prepareCompose(Rigid.bone(ankle))(socket));
  const normal: Vector = Q.rotateVector(placed.rotation, { x: 0, y: 1, z: 0 });
  const point: Vector | undefined = target ? placed.position
    : support.kind === "ground" && support.point ? Rigid.preparePoint(placed)(support.point) : undefined;
  const rest: Frame = Rigid.prepareRelative(placed)({
    position: point ?? V.addScaled(entry.position, normal, V.dot(V.subtract(placed.position, entry.position), normal)),
    rotation: Q.multiply(MathOps.rotationBetween(Q.rotateVector(entry.rotation, { x: 0, y: -1, z: 0 }), normal), entry.rotation),
  });
  const ball: boolean = name === "ballLeft" || name === "ballRight";
  contacts.push({ performer, action, start, end, part, kind: "plant", support, counterpart,
    // Preserve material identity for subsequent rides. A bare ankle-local
    // point cannot distinguish a ball plant from a sole on the next span.
    socket: ball ? "ball" : { type: "point", point: socket.position } });

  const parent = Rigid.prepareParent(socket);
  const thigh: number = V.distance(top.worldPosition, fold.worldPosition);
  const shin: number = V.distance(fold.worldPosition, ankle.worldPosition);
  const seated: boolean = target !== undefined && posture === "seat";
  const terms = target && posture !== "stand" ? pedalTerms(rig, performer, side, target, socket.position)(1) : null;
  goals.push({ performer, action, start, end, limb: `${side}Leg`,
    terms: () => terms,
    at(instant, rider) {
      const live = station(instant);
      const joint = rider.bones?.[hip], middle = rider.bones?.[knee];
      if (!live || !joint || !middle) return fail("a placed surface and a posed leg", "The surface or the leg disappeared during the ride.");
      let goal: Frame = parent(Rigid.prepareCompose(live)(rest));
      const world = Rigid.preparePoint(rider.root);
      let bend: Vector = world(middle.worldPosition);
      if (seated) {
        // Use the sagittal normal of the hip-to-ankle chord. It points
        // forward at the bottom of a pedal stroke and up at full extension.
        const origin: Vector = world(joint.worldPosition);
        const pedalled: boolean = rig.human === true && ball;
        // The ball bears on the pedal. The heel rises as the knee folds over
        // the top of the stroke instead of closing the ankle.
        if (pedalled) goal = pitchFoot(origin, goal, thigh, shin, socket.position, Rom.ANKLE_DORSIFLEXION.unloaded);
        const pole: Vector = V.cross(V.subtract(goal.position, origin), Q.rotateVector(rider.root.rotation, { x: 1, y: 0, z: 0 }));
        if (V.length(pole) > 0) bend = V.add(goal.position, pole);
        if (pedalled) bend = footBend(origin, goal, thigh, shin, bend);
      }
      return { success: true, value: {
        point: goal.position, rotation: goal.rotation, bend,
        reach: "exact", planted: true, contact: socket.position,
        limits: [{ contact: socket.position, bound: Tolerance.FILM_SITE }],
      } };
    },
  });
  return { success: true, value: null };
}
