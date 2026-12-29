import type { IAutoMovieEnvironmentTerrain } from "@automovie/interface";

import { AutoMovieEnvironmentFeature } from "../../../index";
import { plainBox } from "./plainBox";

export function plantedParcel(count: number): Omit<IAutoMovieEnvironmentTerrain, "type"> {
  return {
    width: 20, depth: 20, tolerance: 0.01, relief: { type: "plane" },
    finish: { color: "#85846a", roughness: 0.6 },
    plantings: [{
      id: "grove", count, spacing: 1,
      area: { type: "disk", center: { x: 10, z: 10 }, radius: 6 },
      species: [AutoMovieEnvironmentFeature.tree({
        id: "stem", trunk: 0.2,
        model: { part: plainBox([0.2, 2, 0.2], { mount: "base" }) },
      })],
    }],
  };
}
