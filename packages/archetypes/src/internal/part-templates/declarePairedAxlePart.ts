import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeWheelModule } from "../../models/vehicles/land/AutoMovieArchetypeWheelModule";
import { scaled } from "../authored-measures/scaled";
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
      west: partPort([negHalfTrack, halfHeight, 0], "support"),
      east: partPort([halfTrack, halfHeight, 0], "support"),
    },
  });

  const steerRange = params.steerRange;

  return A.assemble({
    base: "carrier",
    uses: {
      carrier: A.use(carrier),
      left: leftUse,
      right: rightUse,
    },
    joins:
      steerRange !== undefined
        ? {
            leftSteer: A.hinge(
              A.ref("carrier", "west"),
              A.ref("left", "base"),
              steerRange,
            ),
            rightSteer: A.hinge(
              A.ref("carrier", "east"),
              A.ref("right", "base"),
              steerRange,
            ),
          }
        : {
            west: A.fixed(A.ref("carrier", "west"), A.ref("left", "base")),
            east: A.fixed(A.ref("carrier", "east"), A.ref("right", "base")),
          },
    ports: {
      base: A.ref("carrier", "base"),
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
