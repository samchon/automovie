import type { IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeSkin as Skin } from "../../../templates/AutoMovieArchetypeSkin";

/** Two accordion end boards with a drawn sleeve between their facing edges. */
export function accordionBellows(): IAutoMoviePartAssembly {
  const point = (x: number, y: number, z: number): IAutoMoviePartPort => ({
    accepts: "both", frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
  });
  const board = (edge: number, guide: number) => A.leaf({
    element: {
      shape: { type: "box", width: 0.24, height: 0.02, depth: 0.16 },
      material: "wood", weight: { type: "density", kgPerM3: 500 },
    },
    ports: {
      guide: point(0, guide, 0),
      nearLeft: point(-0.12, edge, 0.08),
      nearRight: point(0.12, edge, 0.08),
      farRight: point(0.12, edge, -0.08),
      farLeft: point(-0.12, edge, -0.08),
    },
  });
  const skin = Skin.declare({
    outcome: "drawn",
    web: {
      closed: true, material: "cloth", color: "#67212a",
      lines: ["nearLeft", "nearRight", "farRight", "farLeft"].map((corner) => [
        { at: A.ref("lower", corner) }, { at: A.ref("upper", corner) },
      ]),
    },
  });
  return A.assemble({
    base: "lower",
    uses: { lower: A.use(board(0.01, 0.09)), upper: A.use(board(-0.01, -0.01)) },
    joins: { extend: A.slide(A.ref("lower", "guide"), A.ref("upper", "guide"), [0, 0.16]) },
    controls: { extend: { joint: "extend" } },
    ports: { lowerEdge: A.ref("lower", "nearLeft"), upperEdge: A.ref("upper", "nearLeft") },
    ...(skin.contact === "none" ? { webs: { bellows: skin.web } } : {}),
  });
}
