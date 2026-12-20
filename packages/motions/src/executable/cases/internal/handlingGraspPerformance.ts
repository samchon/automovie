import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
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

/** The original 70 by 190 mm probe, centred above the bottle's floor mark. */
export const glass: IAutoMoviePhysicalShapeCapsule = {
  id: "glass", material: "glass", kind: "capsule", radius: 0.035, halfLength: 0.06,
  transform: { position: { x: 0, y: 0.095, z: 0 }, rotation: origin.rotation },
};

interface IMarks {
  place: IAutoMovieVector3;
  target: IAutoMovieVector3;
  lift: number;
}

/** Rehearse the two stance marks before staging the pickup and delivery. */
export function handlingGraspPerformance(
  subject: IAutoMovieHumanInput,
  marks?: IMarks,
): IAutoMovieMotionPerformance {
  const seed = `handling-grasp-${subject.id}`;
  const stand = AutoMovieMotionHumanEveryday.stand({ hold: 0.4 });
  let track = AutoMovieMotionHumanChain.subject("a").play({ id: "stand", location, ...stand });
  if (marks !== undefined)
    track = track.play({
      id: "pickUp", location,
      ...AutoMovieMotionHumanHandling.pickUp({
        prop: "bottle", handle: "handle", hand: "right", lift: marks.lift,
      }),
    });
  track = track.play({
    id: "walk", location,
    ...AutoMovieMotionHumanGait.walk({
      to: { x: 0, y: 0, z: 0.6 },
      // Two equal advances and a closing step. WalkParams gives 120 steps/min
      // and WalkGait gives 40% swing per stride. The 6 cm stage direction is
      // the reference mid-swing lift in c86e551ac2^:locomotion/WALK_LIFT.ts
      // (Perry and Burnfield mid-swing, Winter segment table).
      steps: { lead: "left", length: 0.3, period: 0.5, swing: 0.8, lift: 0.06 },
    }),
  });
  if (marks !== undefined)
    track = track.play({
      id: "putDown", location,
      ...AutoMovieMotionHumanHandling.putDown({
        prop: "bottle", to: marks.target, yaw: 0, hand: "right",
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
              id: "handle", kind: "handle", grip: "power", aperture: 2 * glass.radius,
              extent: null,
              frame: {
                translation: glass.transform.position,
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
