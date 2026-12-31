import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTaper } from "../../../primitives/shapes/AutoMovieArchetypeTaper";

/** A convex hull of authored corners with bounds-aligned mounts and optional handles. */
export function declareTaperConvex(input: AutoMovieArchetypeTaper.IConvexInput): IAutoMoviePartLeaf {
  const points: readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelPoint,
    string
  >[] = input.points.map((point) => {
    if ("x" in point) return { x: point.x, y: point.y, z: point.z };
    return { x: point[0], y: point[1], z: point[2] };
  });
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "convex",
    points,
  };
  const flip = [{ axis: "x" as const, degrees: 180 }];
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: {
        type: "turns",
        xyz: [0, 0, 0],
        turns: input.by === "top" ? flip : [],
      },
      project: {
        type: "bounds",
        align: {
          x: "center",
          y: input.by === "top" ? "max" : "min",
          z: "center",
        },
      },
      accepts: "both",
    },
    bottom: {
      frame: { type: "turns", xyz: [0, 0, 0], turns: flip },
      project: { type: "bounds", align: { x: "center", y: "min", z: "center" } },
      accepts: "support",
    },
    top: {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      project: { type: "bounds", align: { x: "center", y: "max", z: "center" } },
      accepts: "support",
    },
  };
  const sites: Record<
    string,
    IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>
  > = {};
  if (input.handles !== undefined) {
    for (const [name, handle] of Object.entries(input.handles)) {
      const middle = handle.middle === undefined ? [0, 0] as const : handle.middle;
      sites[name] = AutoMovieArchetypeContact.of({
        frame: {
          type: "facing",
          xyz: [middle[0], handle.at, middle[1]],
          out: handle.palm,
          along: [0, 1, 0],
        },
        shape: { type: "handle", length: handle.length, radius: handle.radius },
      });
    }
  }
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    ...(input.handles !== undefined ? { sites } : {}),
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}
