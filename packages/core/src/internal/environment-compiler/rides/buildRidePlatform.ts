import type { IAutoMovieModel } from "@automovie/interface";

import { of } from "../../rigid-transforms/transform/of";
import { identity } from "../../rotation/quaternion/identity";
import { buildEnvironmentSolid } from "../buildEnvironmentSolid";
import type { IRidePlatform } from "./IRidePlatform";

/** A platform's solid about the middle of its face. */
export function buildRidePlatform({ station }: IRidePlatform): IAutoMovieModel {
  const { width, length, thickness, finish } = station;
  return buildEnvironmentSolid("platform", "platform", finish, [
    {
      id: "platform",
      geometry: {
        type: "primitive",
        shape: { type: "box", width, height: thickness, depth: length },
      },
      transform: of({ x: 0, y: -thickness / 2, z: 0 }, identity()),
    },
  ]);
}
