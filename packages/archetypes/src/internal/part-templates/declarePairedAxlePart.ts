import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeWheelModule } from "../../models/vehicles/land/AutoMovieArchetypeWheelModule";
import { scaled } from "../authored-measures/scaled";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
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
      : AutoMovieArchetypePart.use(AutoMovieArchetypeWheelModule.compose());
  const rightUse =
    params.right !== undefined
      ? asPartUse(params.right)
      : AutoMovieArchetypePart.use(AutoMovieArchetypeWheelModule.compose());
  const track = params.track ?? 1.0;
  const carrierWidth = params.carrierWidth ?? 2.0;
  const carrierHeight = params.carrierHeight ?? 0.02;
  const carrierDepth = params.carrierDepth ?? 0.6;
  const rolling: boolean = params.rolling ?? true;
  const halfTrack = scaled(0.5, track);
  const negHalfTrack = scaled(-0.5, track);
  const halfHeight = scaled(0.5, carrierHeight);
  const negHalfHeight = scaled(-0.5, carrierHeight);

  const carrier: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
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
  const leftKnuckle = AutoMovieArchetypePart.frame({
    kingpin: partPort([0, 0, 0], "base"),
    axle: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
  });
  const rightKnuckle = AutoMovieArchetypePart.frame({
    kingpin: partPort([0, 0, 0], "base"),
    axle: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_NEG_X_ROLL),
  });

  const steerRange = params.steerRange;
  const leftPivot = [
    AutoMovieArchetypePart.ref("carrier", "left"),
    AutoMovieArchetypePart.ref("leftKnuckle", "kingpin"),
  ] as const;
  const rightPivot = [
    AutoMovieArchetypePart.ref("carrier", "right"),
    AutoMovieArchetypePart.ref("rightKnuckle", "kingpin"),
  ] as const;

  return AutoMovieArchetypePart.assemble({
    base: "carrier",
    uses: {
      carrier: AutoMovieArchetypePart.use(carrier),
      leftKnuckle: AutoMovieArchetypePart.use(leftKnuckle),
      rightKnuckle: AutoMovieArchetypePart.use(rightKnuckle),
      left: leftUse,
      right: rightUse,
    },
    joins: {
      ...(steerRange !== undefined
        ? {
            leftSteer: AutoMovieArchetypePart.hinge(...leftPivot, steerRange),
            rightSteer: AutoMovieArchetypePart.hinge(...rightPivot, steerRange),
          }
        : {
            leftHold: AutoMovieArchetypePart.fixed(...leftPivot),
            rightHold: AutoMovieArchetypePart.fixed(...rightPivot),
          }),
      leftMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("leftKnuckle", "axle"), AutoMovieArchetypePart.ref("left", "base")),
      rightMount: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rightKnuckle", "axle"),
        AutoMovieArchetypePart.ref("right", "base"),
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("carrier", "base"),
      top: AutoMovieArchetypePart.ref("carrier", "top"),
      leftMark: AutoMovieArchetypePart.ref("left", "mark"),
      rightMark: AutoMovieArchetypePart.ref("right", "mark"),
    },
    controls: {
      leftSpin: AutoMovieArchetypePart.ref("left", "spin"),
      rightSpin: AutoMovieArchetypePart.ref("right", "spin"),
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
            leftRoad: AutoMovieArchetypePart.ref("left", "road"),
            rightRoad: AutoMovieArchetypePart.ref("right", "road"),
          },
        }
      : {}),
  });
}
