import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import { environmentPatch } from "./environmentPatch";
import { groundShape } from "./groundShape";

/**
 * Turn a neutral loaded deck spine (an ordered polyline of world 3D nodes along the
 * span, such as the settled equilibrium of a rope bridge under load) into piecewise-
 * planar walkable ground patches and route-planner collision shapes.
 *
 * Keeps Geometry independent of any physics solver: callers supply only the neutral
 * deformed node positions and deck width.
 */
export function loadedDeckGround(props: {
  readonly entryId: string;
  readonly spaceId: string;
  readonly width: number;
  readonly nodes: readonly IAutoMovieVector3[];
  readonly material?: IAutoMovieSurface["material"];
  readonly depth?: number;
  readonly digest: (value: unknown) => string;
}): {
  readonly patches: readonly IEnvironmentState.IPatch[];
  readonly shapes: readonly IAutoMovieEnvironmentCollisionShape[];
} {
  const { entryId, spaceId, width, nodes, material = "wood", depth = 0.05, digest } = props;
  if (width <= 0) throw new RangeError("Loaded deck width must be positive");
  if (nodes.length < 2) throw new RangeError("Loaded deck requires at least two spine nodes");

  const halfWidth: number = width / 2;
  const patches: IEnvironmentState.IPatch[] = [];
  const shapes: IAutoMovieEnvironmentCollisionShape[] = [];
  const identity = environmentFrame();

  for (let i: number = 0; i < nodes.length - 1; ++i) {
    const a: IAutoMovieVector3 = nodes[i]!;
    const b: IAutoMovieVector3 = nodes[i + 1]!;
    const dx: number = b.x - a.x;
    const dz: number = b.z - a.z;
    const run: number = hypotBinary64(dx, dz);
    if (run <= 0) throw new RangeError(`Loaded deck bay ${i} has zero horizontal run`);
    const dy: number = b.y - a.y;
    // Direction unit vector along horizontal run and perpendicular deck-width unit vector.
    const ux: number = dx / run;
    const uz: number = dz / run;
    const px: number = -uz * halfWidth;
    const pz: number = ux * halfWidth;

    // Constant slope along the bay direction, zero cross-slope perpendicular to it.
    const grade: number = dy / run;
    const slopeX: number = grade * ux;
    const slopeZ: number = grade * uz;
    const originHeight: number = a.y - slopeX * a.x - slopeZ * a.z;

    const surface: IAutoMovieSurface = {
      id: `bay_${i}`,
      kind: "deck",
      material,
      height: {
        kind: "plane",
        originHeight,
        slopeX,
        slopeZ,
      },
      polygon: [
        { x: a.x - px, y: 0, z: a.z - pz },
        { x: b.x - px, y: 0, z: b.z - pz },
        { x: b.x + px, y: 0, z: b.z + pz },
        { x: a.x + px, y: 0, z: a.z + pz },
      ],
    };

    const patch: IEnvironmentState.IPatch = {
      ...environmentPatch(entryId, spaceId, surface, identity, true),
      depth,
    };
    patches.push(patch);
    shapes.push(groundShape(patch, digest));
  }

  return { patches, shapes };
}
