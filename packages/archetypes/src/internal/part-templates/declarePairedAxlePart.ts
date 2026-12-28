import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeWheelModule } from "../../models/vehicles/land/AutoMovieArchetypeWheelModule";
import { scaled } from "../authored-measures/scaled";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { declareWheelModulePart } from "./declareWheelModulePart";
import { partPort } from "./partPort";

/**
 * Mount two independent wheel modules on one carrier beam with optional independent steering pivots.
 */
export function declarePairedAxlePart(
  params: AutoMovieArchetypeWheelModule.IPairedAxleParams = {},
): IAutoMoviePartAssembly {
  const leftUse =
    params.left !== undefined
      ? asPartUse(params.left)
      : A.use(declareWheelModulePart());
  const rightUse =
    params.right !== undefined
      ? asPartUse(params.right)
      : A.use(declareWheelModulePart());
  const track = params.track ?? 1.0;
  const carrierWidth = params.carrierWidth ?? 2.0;
  const carrierHeight = params.carrierHeight ?? 0.02;
  const carrierDepth = params.carrierDepth ?? 0.6;
  const rolling: boolean = params.rolling ?? true;
  const halfTrack = scaled(0.5, track);
  const negHalfTrack = scaled(-0.5, track);
  const halfHeight = scaled(0.5, carrierHeight);
  const negHalfHeight = scaled(-0.5, carrierHeight);

  const carrier: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "box",
        width: carrierWidth,
        height: carrierHeight,
        depth: carrierDepth,
      },
      material: "steel",
      weight: { type: "density", kgPerM3: 7850 },
    },
    ports: {
      base: partPort([0, negHalfHeight, 0], "base"),
      top: partPort([0, halfHeight, 0], "both"),
      left: partPort([halfTrack, 0, 0], "support"),
      right: partPort([negHalfTrack, 0, 0], "support"),
    },
    drawing: JOINERY_DRESSES.board,
  });

  // The kingpin stands upright and carries a level axle that points out of the vehicle.
  const leftKnuckle = A.frame({
    kingpin: partPort([0, 0, 0], "base"),
    axle: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
  });
  const rightKnuckle = A.frame({
    kingpin: partPort([0, 0, 0], "base"),
    axle: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_NEG_X_ROLL),
  });

  const steerRange = params.steerRange;
  const leftPivot = [
    A.ref("carrier", "left"),
    A.ref("leftKnuckle", "kingpin"),
  ] as const;
  const rightPivot = [
    A.ref("carrier", "right"),
    A.ref("rightKnuckle", "kingpin"),
  ] as const;

  return A.assemble({
    base: "carrier",
    uses: {
      carrier: A.use(carrier),
      leftKnuckle: A.use(leftKnuckle),
      rightKnuckle: A.use(rightKnuckle),
      left: leftUse,
      right: rightUse,
    },
    joins: {
      ...(steerRange !== undefined
        ? {
            leftSteer: A.hinge(...leftPivot, steerRange),
            rightSteer: A.hinge(...rightPivot, steerRange),
          }
        : {
            leftHold: A.fixed(...leftPivot),
            rightHold: A.fixed(...rightPivot),
          }),
      leftMount: A.fixed(A.ref("leftKnuckle", "axle"), A.ref("left", "base")),
      rightMount: A.fixed(
        A.ref("rightKnuckle", "axle"),
        A.ref("right", "base"),
      ),
    },
    ports: {
      base: A.ref("carrier", "base"),
      top: A.ref("carrier", "top"),
      leftMark: A.ref("left", "mark"),
      rightMark: A.ref("right", "mark"),
    },
    controls: {
      leftSpin: A.ref("left", "spin"),
      rightSpin: A.ref("right", "spin"),
      ...(steerRange !== undefined
        ? {
            leftSteer: { joint: "leftSteer" },
            rightSteer: { joint: "rightSteer" },
          }
        : {}),
    },
    ...(rolling
      ? {
          bands: {
            leftRoad: A.ref("left", "road"),
            rightRoad: A.ref("right", "road"),
          },
        }
      : {}),
  });
}
