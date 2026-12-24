import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionBodyState,
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRange } from "./IRange";
import { copyOrbitalFrame as copyFrame } from "./copyOrbitalFrame";
import { holdOrbitalFrame as hold } from "./holdOrbitalFrame";
import { landingClearanceSign } from "./landingClearanceSign";
import { polynomialRange } from "./polynomialRange";
import { squaredQuadratic } from "./squaredQuadratic";
import { thrustFrame } from "./thrustFrame";
import { zero } from "./zero";

/**
 * Plans a powered landing onto a pad.
 */
export function orbitLand(
  props: {
    start: number; touchdown: number; gravity: number; sink: number;
    minimum: number; maximum: number; tilt: number;
    from: IAutoMovieMotionBodyState; pad: IAutoMovieVector3;
  },
) {
  const {
    start,
    touchdown: end,
    gravity,
    sink,
    minimum,
    maximum,
    tilt,
  } = props;
  if (end <= start) return null;
  if (sink < 0) return null;
  if (tilt <= 0 || tilt >= 90) return null;
  const from: IAutoMovieMotionBodyState = {
    position: AutoMovieGeometryVector3.copy(props.from.position),
    velocity: AutoMovieGeometryVector3.copy(props.from.velocity),
  };
  const pad: IAutoMovieVector3 = AutoMovieGeometryVector3.copy(props.pad);
  const duration: number = end - start;
  const inverse: number = 1 / duration;
  const terminal: IAutoMovieVector3 = { x: 0, y: -sink, z: 0 };
  const b1: IAutoMovieVector3 = { x: 0, y: sink * duration, z: 0 };
  const offset: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    from.position,
    pad,
  );
  const displacement: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    offset,
    b1,
  );
  const slope: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    AutoMovieGeometryVector3.scale(from.velocity, -duration),
    b1,
  );
  // Integrate Klumpp's quadratic in time-to-go with zero terminal acceleration.
  const b3: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    AutoMovieGeometryVector3.scale(displacement, 4),
    slope,
  );
  const b4: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    slope,
    AutoMovieGeometryVector3.scale(displacement, 3),
  );

  if (vectorOverflows(b1) || vectorOverflows(b3) || vectorOverflows(b4))
    return null;
  const clearance: number = landingClearanceSign(b1.y, b3.y, b4.y);
  if (offset.y <= 0 || clearance <= 0) return null;

  const weight: IAutoMovieVector3 = { x: 0, y: gravity, z: 0 };
  const linear: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    b3,
    6 * inverse ** 2,
  );
  const quadratic: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    b4,
    12 * inverse ** 2,
  );
  const size: IRange | null = polynomialRange(
    squaredQuadratic(weight, linear, quadratic),
  );
  if (size === null) return null;
  if (
    size.minimum < minimum ** 2 ||
    size.maximum > maximum ** 2 ||
    minimum < 0 ||
    maximum < minimum
  )
    return null;
  const rise: IRange | null = polynomialRange([gravity, linear.y, quadratic.y]);
  const tangent: number = Math.tan(tilt * (Math.PI / 180));
  const horizontal: number[] = squaredQuadratic(
    zero(),
    { x: linear.x, y: 0, z: linear.z },
    { x: quadratic.x, y: 0, z: quadratic.z },
  );
  const cone: IRange | null = polynomialRange(
    squaredQuadratic(
      { x: 0, y: gravity * tangent, z: 0 },
      { x: 0, y: linear.y * tangent, z: 0 },
      { x: 0, y: quadratic.y * tangent, z: 0 },
    ).map((value: number, i: number): number => value - horizontal[i]!),
  );
  if (rise === null || cone === null) return null;
  if (rise.minimum <= 0 || cone.minimum < 0) return null;

  const terminalJerk: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    linear,
    -inverse,
  );
  const jerkSlope: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    quadratic,
    -2 * inverse,
  );
  const v3: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    b3,
    -3 * inverse,
  );
  const v4: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    b4,
    -4 * inverse,
  );
  if (
    vectorOverflows(v3) ||
    vectorOverflows(v4) ||
    vectorOverflows(terminalJerk) ||
    vectorOverflows(jerkSlope)
  )
    return null;

  function acceleration(u: number): IAutoMovieVector3 {
    return AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.add(
        linear,
        AutoMovieGeometryVector3.scale(quadratic, u),
      ),
      u,
    );
  }
  function frame(
    u: number,
    position: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
  ): IAutoMovieMotionFrameSample {
    const net: IAutoMovieVector3 = acceleration(u);
    const force: IAutoMovieVector3 = AutoMovieGeometryVector3.add(weight, net);
    const derivative: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      terminalJerk,
      AutoMovieGeometryVector3.scale(jerkSlope, u),
    );
    return {
      ...thrustFrame(position, force, derivative),
      velocity,
      acceleration: net,
    };
  }
  const first: IAutoMovieMotionFrameSample = frame(
    1,
    from.position,
    from.velocity,
  );
  const last: IAutoMovieMotionFrameSample = frame(0, pad, terminal);
  return {
    start,
    end,
    instants: [
      { time: start, label: "ignition" },
      { time: end, label: "touchdown" },
    ],
    at: (t: number): IAutoMovieMotionFrameSample => {
      if (t < start) return hold(from.position, first.transform.rotation);
      if (t === start) return copyFrame(first);
      if (t === end) return copyFrame(last);
      if (t > end) return hold(pad, last.transform.rotation);
      const u: number = (end - t) * inverse;
      const u2: number = u * u;
      const position: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
        pad,
        AutoMovieGeometryVector3.scale(
          AutoMovieGeometryVector3.add(
            b1,
            AutoMovieGeometryVector3.scale(
              AutoMovieGeometryVector3.add(
                b3,
                AutoMovieGeometryVector3.scale(b4, u),
              ),
              u2,
            ),
          ),
          u,
        ),
      );
      const velocity: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
        terminal,
        AutoMovieGeometryVector3.scale(
          AutoMovieGeometryVector3.add(
            v3,
            AutoMovieGeometryVector3.scale(v4, u),
          ),
          u2,
        ),
      );
      return frame(u, position, velocity);
    },
  };
}

function vectorOverflows(v: IAutoMovieVector3) {
  return !Number.isFinite(v.x) ||
    !Number.isFinite(v.y) ||
    !Number.isFinite(v.z);
}
