import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/internal/handlingGraspPerformance.ts", line: 43, column: 15,
};
const origin: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};

interface IMarks {
  place: IAutoMovieVector3;
  target: IAutoMovieVector3;
  lift: number;
}

/** Rehearse the two stance marks before staging the pickup and delivery. */
export function handlingGraspPerformance(
  subject: IAutoMovieHumanInput,
  steps: IAutoMovieMotionHumanWalkParams.ISteps | undefined,
  marks?: IMarks,
): IAutoMovieMotionPerformance {
  const seed = `handling-grasp-${subject.id}`;
  const stand = AutoMovieMotionHumanEveryday.stand({ hold: 0.4 });
  let track = AutoMovieMotionHumanChain.subject("a").play({ id: "stand", location, ...stand });
  if (marks !== undefined)
    track = track.play({
      id: "pickUp", location,
      ...AutoMovieMotionHumanHandling.pickUp({
        prop: "bottle", handle: "handle", hand: "right", lift: marks.lift, gripClosed: 0.15,
      }),
    });
  track = track.play({
    id: "walk", location,
    ...AutoMovieMotionHumanGait.walk({
      to: { x: 0, y: 0, z: 0.6 },
      // Leave an unscheduled route visible to the compiler when the case
      // supplies no step clock or measured ankle rise.
      ...(steps === undefined ? {} : { steps }),
    }),
  });
  if (marks !== undefined)
    track = track.play({
      id: "putDown", location,
      ...AutoMovieMotionHumanHandling.putDown({
        prop: "bottle", to: marks.target, yaw: 0, hand: "right", carry: 0.8, releaseSeconds: 0.2, release: 0.5,
        setback: 0.05, retreat: 0.05,
      }),
    }).play({ id: "rest", location, ...stand });
  return {
    type: "performance", location, id: marks === undefined ? seed + "-rehearsal" : seed,
    performers: [{
      id: "a", location, seed,
      source: { type: "spawn", subject, frame: origin },
      profile: { proficiency: { type: "level", level: "trained" } },
      actions: track.actions,
    }],
    props: marks === undefined ? [] : [bottle(marks.place)],
  };
}

/** The handle's local X runs up the glass and local Y faces the performer. */
function bottle(position: IAutoMovieVector3): IAutoMovieMotionPerformance.IProp {
  return {
    id: "bottle", location, points: {}, frame: { position, rotation: origin.rotation },
    subject: {
      type: "supplied-model", id: "glass-bottle", location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id: "glass-bottle",
            bones: [{
              bone: "glass", parent: null, joint: { type: "fixed" },
              rest: {
                translation: origin.position, rotation: origin.rotation,
                scale: { x: 1, y: 1, z: 1 },
              },
            }],
          },
          bodies: [], slots: [], effectors: [],
          sites: [{
            id: "handle", link: "glass",
            affordance: {
              id: "handle", kind: "handle", grip: "power", aperture: 2 * handlingGraspPerformance.glass.radius,
              extent: null,
              frame: {
                translation: handlingGraspPerformance.glass.transform.position,
                rotation: { x: -0.5, y: -0.5, z: 0.5, w: 0.5 },
                scale: { x: 1, y: 1, z: 1 },
              },
            },
          }],
        },
      },
    },
  };
}

export namespace handlingGraspPerformance {
  /** The original 70 by 190 mm probe, centred above the bottle's floor mark. */
  export const glass: IAutoMoviePhysicalShapeCapsule = {
    id: "glass", material: "glass", kind: "capsule", radius: 0.035, halfLength: 0.06,
    transform: { position: { x: 0, y: 0.095, z: 0 }, rotation: origin.rotation },
  };
}
