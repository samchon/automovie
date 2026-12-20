import { AutoMovieGeometrySeamStation } from "@automovie/geometry";
import type {
  IAutoMovieHumanFootBody,
  IAutoMovieHumanLimbFrame,
  IAutoMovieLoftChain,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { AutoMovieHumanLimbFrame } from "../../../generation/anatomy/AutoMovieHumanLimbFrame";
import { humanLimbFrameControls } from "../../kinematics/limb-frame/humanLimbFrameControls";
import { HUMAN_FOOT_BODY_ORDER } from "../foot-body/HUMAN_FOOT_BODY_ORDER";
import { humanFootReflectionSample } from "../foot-reflection/humanFootReflectionSample";

/** The body's chain for a side. */
export function humanFootBodyChainOf(
  body: IAutoMovieHumanFootBody.IBody,
  name: string,
  sign: 1 | -1,
  reliefs: IAutoMovieLoftRelief[],
): IAutoMovieLoftChain {
  const last: number = body.stations.length - 1;
  function sided(station: number): IAutoMovieHumanLimbFrame.ISample {
    return humanFootReflectionSample(body.sample(station), sign);
  }
  const layers: IAutoMovieLoftChain.ILayer[] = body.stations.map(
    (station: number, j: number): IAutoMovieLoftChain.ILayer => {
      const here: IAutoMovieHumanLimbFrame.ISample = sided(station);
      const lo: number = j === 0 ? station : station - STEP;
      const hi: number = j === last ? station : station + STEP;
      const h: Controls = humanLimbFrameControls(
        here,
        HUMAN_FOOT_BODY_ORDER,
      );
      const a: Controls = humanLimbFrameControls(
        sided(lo),
        HUMAN_FOOT_BODY_ORDER,
      );
      const b: Controls = humanLimbFrameControls(
        sided(hi),
        HUMAN_FOOT_BODY_ORDER,
      );
      function slope(p: readonly number[], q: readonly number[]): number[] {
        return p.map(
          (v: number, i: number): number => (q[i]! - v) / (hi - lo),
        );
      }
      return {
        y: station,
        frame: here.frame,
        coefficients: h.coefficients,
        slopes: slope(a.coefficients, b.coefficients),
        lift: h.lift,
        liftSlopes: slope(a.lift, b.lift),
      };
    },
  );
  // Along its stations the chain takes the shared C2 rule: every
  // coefficient, lift and plane component the natural spline through its
  // layers, so the hand-over from the yaw fan to the turn fan at the square
  // plane is a C2 change of plane, not a switch.
  return AutoMovieGeometrySeamStation.continuous({
    name,
    basis: "spline",
    order: HUMAN_FOOT_BODY_ORDER,
    samples: HUMAN_FOOT_BODY_ORDER,
    rule: "arclength",
    layers,
    reliefs,
  });
}

/**
 * A section's spline controls and lift.
 */
type Controls = ReturnType<typeof AutoMovieHumanLimbFrame.controls>;

/**
 * Station step of the body's slopes, mm.
 */
const STEP: number = 0.02;
