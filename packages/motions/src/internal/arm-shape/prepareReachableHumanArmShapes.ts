import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HUMAN_ARM_SURFACE_PROBE } from "../arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import type { HumanArmSegment } from "../../posture/internal/HumanArmSegment";

/*
 * The frame's shapes some placement of the arm can bring a probe or a
 * segment's bounding sphere within a reach of, whatever its coordinates, so
 * no reading of the arm reads another.
 *
 * The shoulder's point is the frame's own and every link is rigid, so a probe
 * riding a segment lies no farther from the shoulder than the links before
 * its segment's joint plus its own distance from that joint (the triangle
 * inequality along the chain), and a segment's bounding sphere no farther
 * than the links plus its centre's offset and its radius. With `far` the
 * greatest of those, each plus its probe's radius, a shape whose sphere
 * stands `far + reach` or more from the shoulder has a sphere gap of at least
 * `radius + reach` to every probe.
 * Parameter at: The frame.
 * Parameter reach: The greatest reach the screens are asked, metres, beyond a
 * probe's radius.
 * Returns: The reader of the shapes' indices, ascending, at the arm placed at
 * any coordinates in this frame, with its collider probes; only its rigid
 * distances are read.
 */
export function prepareReachableHumanArmShapes(
  at: IAutoMovieMotionHumanArmGeometry.IFrame,
  reach: number,
): (placed: IAutoMovieMotionHumanArmGeometry.IPlaced) => number[] {
  // How far each segment's bounding sphere extends from the segment's joint.
  const { upper, lower, hand }: IAutoMovieMotionHumanArmGeometry.IFrame["bounds"] =
    at.bounds;
  const upperExtent: number =
    AutoMovieEngineVector3.length(upper.centre);
  const lowerExtent: number =
    AutoMovieEngineVector3.length(lower.centre);
  const handExtent: number = AutoMovieEngineVector3.length(hand.centre);
  return (placed: IAutoMovieMotionHumanArmGeometry.IPlaced): number[] => {
    // How far each segment's joint can stand from the shoulder.
    const toElbow: number = AutoMovieEngineVector3.distance(
      placed.elbow,
      placed.shoulder,
    );
    const toWrist: number =
      toElbow + AutoMovieEngineVector3.distance(placed.wrist, placed.elbow);
    let far: number = 0;
    placed.probes.forEach(
      ([p, r]: readonly [IAutoMovieVector3, number], probe: number): void => {
        const owner: HumanArmSegment =
          probe >= HUMAN_ARM_SURFACE_PROBE
            ? at.surface[probe - HUMAN_ARM_SURFACE_PROBE]!.owner
            : probe < 2
              ? "upper"
              : probe < 6
                ? "lower"
                : "hand";
        far = Math.max(
          far,
          owner === "upper"
            ? 0 + AutoMovieEngineVector3.distance(p, placed.shoulder) + r
            : owner === "lower"
              ? toElbow + AutoMovieEngineVector3.distance(p, placed.elbow) + r
              : toWrist + AutoMovieEngineVector3.distance(p, placed.wrist) + r,
        );
      },
    );
    far = Math.max(far, 0 + upperExtent + upper.radius);
    far = Math.max(far, toElbow + lowerExtent + lower.radius);
    far = Math.max(far, toWrist + handExtent + hand.radius);
    const out: number[] = [];
    at.shapes.forEach(
      (shape: IAutoMovieMotionHumanArmGeometry.IShape, i: number): void => {
        if (
          AutoMovieEngineVector3.distance(shape.centre, placed.shoulder) -
            shape.radius <
          far + reach + ROUNDING
        )
          out.push(i);
      },
    );
    return out;
  };
}

/*
 * What `reachable` keeps a shape by beyond its bound, metres: a nanometre, far
 * above the rounding of distances of a metre in doubles (about 1e-16 m) and far
 * below any reach asked, so rounding never drops a shape a screen would
 * return.
 */
const ROUNDING: number = 1e-9;
