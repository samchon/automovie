import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";

import { humanSkeletonMathFromAxisAngle } from "../kinematics/skeleton-math/humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathMultiply } from "../kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import type { IHumanCondyleLaw } from "./IHumanCondyleLaw";
import type { IHumanJawLaw } from "./IHumanJawLaw";

/**
 * Turn the side shifts of a jaw law about the condyle they turn about.
 *
 * In a side shift the condyle on the other side glides forward, down and inward
 * along its path while the condyle on the near side keeps its place but for the
 * Bennett shift that the rigid mandible forces on it. So the chin swings aside
 * and the row of teeth tips. The glide is as long as carries the incisors as far
 * aside as the law does; how far they come forward and down follows from it. A
 * shift that the path is too short for ends with the path. The law's other motions
 * stay as they are.
 *
 * ESTIMATE: the front teeth lead a protrusion, so it keeps the law's plain
 * slide. The condyles' steeper path would close the jaw by about 3 degrees
 * against them, further than the jaw joint closes.
 *
 * @param law The jaw's motions; a side shift is a slide aside without a turn.
 * @param condyles The condyles and their paths.
 * @param notes Takes an entry for each side shift that the path cuts short.
 * @returns The law with its side shifts guided.
 */
export function guideHumanJaw(
  law: IHumanJawLaw, condyles: IHumanCondyleLaw, notes: IAutoMovieConstructionDiagnostic[] = [],
): IHumanJawLaw {
  const half: number = condyles.width / 2;
  const slope: number = condyles.slope / DEGREES;
  const level: number = condyles.end - condyles.straight;
  const inward: number = Math.tan(condyles.inward / DEGREES);
  // The incisors and the opening's centre from the condyles' midpoint.
  const centre: AutoMovieVector3Tuple = [
    -condyles.centre[0],
    -condyles.centre[1],
    0,
  ];
  const incisor: AutoMovieVector3Tuple = [
    law.incisor[0] - law.pivot[0] + centre[0],
    law.incisor[1] - law.pivot[1] + centre[1],
    0,
  ];

  /** The mandible after the condyle on `side` has glided `length`. */
  function glide(side: 1 | -1, length: number): {
    rotation: AutoMovieQuaternionTuple;
    place: (p: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;
  } {
    const straight: number = Math.min(length, condyles.straight);
    const angle: number = slope * (1 - (length - straight) / level);
    const forward: number = straight * Math.cos(slope) +
      (level / slope) * (Math.sin(slope) - Math.sin(angle));
    const down: number = straight * Math.sin(slope) +
      (level / slope) * (Math.cos(angle) - Math.cos(slope));
    // The axis through the condyles, from the left one to the right.
    const yaw: number = Math.asin((side * forward) / condyles.width);
    const roll: number = Math.asin(
      (side * down) / (condyles.width * Math.cos(yaw)),
    );
    const rotation: AutoMovieQuaternionTuple = humanSkeletonMathMultiply(
      humanSkeletonMathFromAxisAngle([1, 0, 0], roll * DEGREES),
      humanSkeletonMathFromAxisAngle([0, 1, 0], yaw * DEGREES),
    );
    const goal: AutoMovieVector3Tuple = [
      forward,
      -down,
      side * (half - forward * inward),
    ];
    const [x, y, z]: AutoMovieVector3Tuple = humanSkeletonMathRotate(rotation, [
      0,
      0,
      side * half,
    ]);
    return {
      rotation,
      place: (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
        const [px, py, pz]: AutoMovieVector3Tuple = humanSkeletonMathRotate(
          rotation,
          p,
        );
        return [px + goal[0] - x, py + goal[1] - y, pz + goal[2] - z];
      },
    };
  }

  return {
    ...law,
    channels: law.channels.map((
      row: IHumanJawLaw["channels"][number],
    ): typeof row => {
      const { channel, axis, degrees, slide } = row;
      if (slide[2] === 0 || degrees !== 0)
        return { channel, axis, degrees, slide };
      // The incisors move away from the gliding condyle, further with its glide.
      const side: 1 | -1 = slide[2] < 0 ? 1 : -1;
      const aside: number = Math.abs(slide[2]);
      const reached = (length: number): number =>
        -side * glide(side, length).place(incisor)[2];
      const furthest: number = reached(condyles.end);
      if (furthest < aside) notes.push({
        node: "jaw",
        contract: "a side shift ends within the path of the condyle",
        detail: `${channel} asks for ${aside.toFixed(1)} mm and the path of the condyle carries the incisors ${furthest.toFixed(1)} mm aside. The shift ends there.`,
      });
      let low: number = 0;
      let high: number = condyles.end;
      while (high - low > PATH_TOLERANCE) {
        const middle: number = (low + high) / 2;
        if (reached(middle) < aside) low = middle;
        else high = middle;
      }
      const { rotation, place } = glide(side, high);
      const [x, y, z]: AutoMovieVector3Tuple = place(centre);
      const sine: number = Math.hypot(rotation[0], rotation[1], rotation[2]);
      return {
        channel,
        axis: [rotation[0] / sine, rotation[1] / sine, rotation[2] / sine],
        degrees: 2 * Math.atan2(sine, rotation[3]) * DEGREES,
        slide: [x - centre[0], y - centre[1], z - centre[2]],
      };
    }),
  };
}

const DEGREES: number = 180 / Math.PI;

/** Own: a glide's length is solved to a nanometre, in mm. */
const PATH_TOLERANCE: number = 1e-6;
