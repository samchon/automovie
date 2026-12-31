import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeShell } from "../../../templates/mechanisms/AutoMovieArchetypeShell";

/** A pear-shaped lute soundbox. The soundboard sits on the rim of the hollow back. */
export function luteBody(depth: number, opening: number): IAutoMoviePartAssembly {
  const port = (z: IAutoMovieModelDeclaration.IExpression<string>): IAutoMoviePartPort => ({
    accepts: "both", frame: { xyz: [0, 0, z], xyzw: [0, 0, 0, 1] },
  });
  const outline = [
    { x: -0.07, y: -0.2 }, { x: 0.07, y: -0.2 },
    { x: 0.15, y: -0.11 }, { x: 0.15, y: 0 },
    { x: 0.04, y: 0.2 }, { x: -0.04, y: 0.2 },
    { x: -0.15, y: 0 }, { x: -0.15, y: -0.11 },
  ];
  const chamber = [
    { x: -0.065, y: -0.19 }, { x: 0.065, y: -0.19 },
    { x: 0.14, y: -0.105 }, { x: 0.14, y: 0 },
    { x: 0.035, y: 0.19 }, { x: -0.035, y: 0.19 },
    { x: -0.14, y: 0 }, { x: -0.14, y: -0.105 },
  ];
  const wood = { material: "wood", weight: { type: "density", kgPerM3: 500 } } as const;
  const ribs = AutoMovieArchetypePart.leaf({
    element: { ...wood, shape: { type: "extrusion", depth, outer: outline, holes: [chamber] } },
    ports: {
      front: port({ operator: "*", left: 0.5, right: depth }),
      rear: port({ operator: "*", left: -0.5, right: depth }),
    },
  });
  const cover = (front: boolean) => AutoMovieArchetypePart.leaf({
    element: {
      ...wood,
      shape: {
        type: "extrusion", depth: 0.004, outer: outline,
        ...(front ? { holes: [[{ center: { x: 0, y: 0 }, radii: { x: opening, y: opening }, from: 0, to: 360 }]] } : {}),
      },
    },
    ports: { inside: port(front ? -0.002 : 0.002) },
  });
  return AutoMovieArchetypeShell.part({
    base: "ribs", body: ribs,
    panels: {
      back: { part: cover(false), demand: { mount: "inside" }, at: AutoMovieArchetypePart.ref("ribs", "rear") },
      soundboard: { part: cover(true), demand: { mount: "inside" }, at: AutoMovieArchetypePart.ref("ribs", "front") },
    },
    publish: { ports: { belly: AutoMovieArchetypePart.ref("soundboard", "inside"), back: AutoMovieArchetypePart.ref("back", "inside") } },
  });
}
