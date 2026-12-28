import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { missGeometry } from "../geometry-result/missGeometry";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import { environmentPatch } from "./environmentPatch";
import { groundShape } from "./groundShape";

/**
 * Turn a neutral loaded deck spine (an ordered polyline of world 3D nodes along the
 * span, such as the settled equilibrium of a rope bridge under load) into piecewise-
 * planar walkable ground patches and route-planner collision shapes.
 *
 * Returns an `IAutoMovieResult` preserving all usable bays beside indexed findings
 * whenever any bay is degenerate (such as zero horizontal run), keeping Geometry
 * independent of any physics solver.
 */
export function loadedDeckGround(props: {
  readonly entryId: string;
  readonly spaceId: string;
  readonly width: number;
  readonly nodes: readonly IAutoMovieVector3[];
  readonly material?: IAutoMovieSurface["material"];
  readonly depth?: number;
  readonly digest: (value: unknown) => string;
}): IAutoMovieResult<
  loadedDeckGround.IValue,
  IAutoMovieGeometryError,
  loadedDeckGround.IValue | null
> {
  const { entryId, spaceId, width, nodes, material = "wood", depth = 0.05, digest } = props;
  const errors: IAutoMovieGeometryError[] = [];

  if (!(width > 0)) {
    errors.push(
      missGeometry("construction", "Loaded deck width must be positive.", {
        path: "$input.width",
        value: width,
        expected: "Positive width in metres",
        fix: "State a deck width greater than 0 m.",
      }),
    );
  }
  if (nodes.length < 2) {
    errors.push(
      missGeometry("construction", "Loaded deck requires at least two spine nodes.", {
        path: "$input.nodes",
        value: nodes.length,
        expected: "At least 2 spine nodes",
        fix: "Provide at least two ordered world positions along the deck span.",
      }),
    );
  }
  if (errors.length > 0) {
    return { success: false, value: null, errors };
  }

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
    if (!(run > 0)) {
      errors.push(
        missGeometry("construction", `Loaded deck bay ${i} has zero horizontal run and is omitted.`, {
          path: `$input.nodes[${i}]`,
          value: { from: a, to: b },
          expected: "Positive horizontal run between consecutive deck nodes",
          fix: "Separate consecutive spine nodes in XZ so the bay carries a walkable surface.",
        }),
      );
      continue;
    }
    const dy: number = b.y - a.y;
    const ux: number = dx / run;
    const uz: number = dz / run;
    const px: number = -uz * halfWidth;
    const pz: number = ux * halfWidth;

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

  const value: loadedDeckGround.IValue = { patches, shapes };
  return errors.length > 0
    ? { success: false, value: patches.length > 0 ? value : null, errors }
    : { success: true, value };
}

export namespace loadedDeckGround {
  export interface IValue {
    readonly patches: readonly IEnvironmentState.IPatch[];
    readonly shapes: readonly IAutoMovieEnvironmentCollisionShape[];
  }
}
