import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanPerformance, IAutoMovieMotionHumanBallPlay, IAutoMovieVector3, IAutoMovieRigidTransform } from "@automovie/interface";

import { prepareInside as humanBallPlayPrepareInside } from "./prepareInside";
import { STEP } from "./STEP";
import { ROUNDS } from "./ROUNDS";

/**
 * The first film second in a window at which a point fixed in the ball's
 * frame passes through a gate toward its credited side.
 *
 * The displayed frame is sampled every 1/240 s. A sign change of the signed
 * distance to the gate plane brackets a crossing, which bisection closes; the
 * crossing counts when it lies inside the gate. A ball that enters and leaves
 * the plane within one interval is not seen, which at 240 Hz needs a reversal
 * within about 4 ms.
 * Parameter performance: The placed performance.
 * Parameter ball: Scene subject id of the ball.
 * Parameter gate: The gate.
 * Parameter from: First film second of the window.
 * Parameter to: Last film second of the window.
 * Parameter offset: The tested point in the ball's frame, metres: its centre for
 * a sphere; the frame origin when absent.
 * Returns: The crossing, or undefined when the ball does not pass the gate in
 * the window.
 * For a malformed window, a non-unit normal, or a
 * rectangle whose up is not in its plane.
 */
export function crossing(
  performance: Pick<IAutoMovieMotionHumanPerformance.IView, "prop">,
  ball: string,
  gate: IAutoMovieMotionHumanBallPlay.IGate,
  from: number,
  to: number,
  offset: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
): IAutoMovieMotionHumanBallPlay.ICrossing | undefined {
  if (to <= from) throw new RangeError("A gate window needs to > from");
  if (Math.abs(AutoMovieEngineVector3.length(gate.normal) - 1) > 1e-9)
    throw new RangeError("A gate normal must be a unit vector");
  if (
    gate.kind === "rectangle" &&
    (Math.abs(AutoMovieEngineVector3.length(gate.up) - 1) > 1e-9 ||
      Math.abs(AutoMovieEngineVector3.dot(gate.up, gate.normal)) > 1e-9)
  )
    throw new RangeError(
      "A rectangle gate's up must be a unit vector in its plane",
    );

  const inside: ReturnType<typeof humanBallPlayPrepareInside> = humanBallPlayPrepareInside(gate);
  const ballAt: (t: number) => IAutoMovieRigidTransform =
    performance.prop(ball);
  function point(t: number): IAutoMovieVector3 {
    const frame: IAutoMovieRigidTransform = ballAt(t);
    return AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, offset),
    );
  }
  function side(at: IAutoMovieVector3): number {
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(at, gate.centre),
      gate.normal,
    );
  }

  const count: number = Math.ceil((to - from) / STEP);
  let before: number = from;
  let distance: number = side(point(before));
  for (let index: number = 1; index <= count; ++index) {
    const after: number = Math.min(to, from + index * STEP);
    const next: number = side(point(after));
    if (distance < 0 && next >= 0) {
      let low: number = before;
      let high: number = after;
      for (let round: number = 0; round < ROUNDS; ++round) {
        const middle: number = (low + high) / 2;
        if (side(point(middle)) < 0) low = middle;
        else high = middle;
      }
      const met: IAutoMovieVector3 = point(high);
      if (inside(met)) return { time: high, point: met };
    }
    before = after;
    distance = next;
  }
  return undefined;
}
