import type { IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSkin } from "../../../templates/mechanisms/AutoMovieArchetypeSkin";

/** Two accordion end boards with a drawn sleeve between their facing edges. */
export function accordionBellows(): IAutoMoviePartAssembly {
  const point = (x: number, y: number, z: number): IAutoMoviePartPort => ({
    accepts: "both", frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
  });
  const board = (edge: number, guide: number) => AutoMovieArchetypePart.leaf({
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
  const skin = AutoMovieArchetypeSkin.declare({
    outcome: "drawn",
    web: {
      closed: true, material: "cloth", color: "#67212a",
      lines: ["nearLeft", "nearRight", "farRight", "farLeft"].map((corner) => [
        { at: AutoMovieArchetypePart.ref("lower", corner) }, { at: AutoMovieArchetypePart.ref("upper", corner) },
      ]),
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "lower",
    uses: { lower: AutoMovieArchetypePart.use(board(0.01, 0.09)), upper: AutoMovieArchetypePart.use(board(-0.01, -0.01)) },
    joins: { extend: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("lower", "guide"), AutoMovieArchetypePart.ref("upper", "guide"), [0, 0.16]) },
    controls: { extend: { joint: "extend" } },
    ports: { lowerEdge: AutoMovieArchetypePart.ref("lower", "nearLeft"), upperEdge: AutoMovieArchetypePart.ref("upper", "nearLeft") },
    ...(skin.contact === "none" ? { webs: { bellows: skin.web } } : {}),
  });
}
