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
 * Uses a bay-anchored 2×2 bilinear heightfield over each bay's local `[minX, maxX] × [minZ, maxZ]`
 * box so linear heights `a.y + sx * (x - a.x) + sz * (z - a.z)` remain exact at large world
 * coordinates without global intercept cancellation. Preserves all usable bays beside indexed
 * findings whenever any bay is degenerate or carries non-finite coordinates.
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

  if (!(width > 0 && width < Infinity)) {
    errors.push(
      missGeometry("construction", "Loaded deck width must be finite and positive.", {
        path: "$input.width",
        value: width,
        expected: "Finite positive width in metres",
        fix: "State a finite deck width greater than 0 m.",
      }),
    );
  }
  if (!(depth >= 0 && depth < Infinity)) {
    errors.push(
      missGeometry("construction", "Loaded deck depth must be finite and non-negative.", {
        path: "$input.depth",
        value: depth,
        expected: "Finite non-negative depth in metres",
        fix: "State a finite deck depth of 0 m or greater.",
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
  const badNodes = new Set<number>();

  for (let i: number = 0; i < nodes.length; ++i) {
    const n: IAutoMovieVector3 = nodes[i]!;
    if (!isFiniteVec3(n)) {
      badNodes.add(i);
      errors.push(
        missGeometry("construction", `Loaded deck spine node ${i} has non-finite coordinates.`, {
          path: `$input.nodes[${i}]`,
          value: n,
          expected: "Finite world 3D coordinates",
          fix: "Provide finite x, y, and z coordinates for every spine node.",
        }),
      );
    }
  }

  for (let i: number = 0; i < nodes.length - 1; ++i) {
    if (badNodes.has(i) || badNodes.has(i + 1)) continue;
    const a: IAutoMovieVector3 = nodes[i]!;
    const b: IAutoMovieVector3 = nodes[i + 1]!;
    const dx: number = b.x - a.x;
    const dz: number = b.z - a.z;
    const run: number = hypotBinary64(dx, dz);
    if (!(run > 0 && run < Infinity)) {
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

    const c0x: number = a.x - px;
    const c0z: number = a.z - pz;
    const c1x: number = b.x - px;
    const c1z: number = b.z - pz;
    const c2x: number = b.x + px;
    const c2z: number = b.z + pz;
    const c3x: number = a.x + px;
    const c3z: number = a.z + pz;

    const minX: number = Math.min(c0x, c1x, c2x, c3x);
    const maxX: number = Math.max(c0x, c1x, c2x, c3x);
    const minZ: number = Math.min(c0z, c1z, c2z, c3z);
    const maxZ: number = Math.max(c0z, c1z, c2z, c3z);
    const spacingX: number = maxX - minX;
    const spacingZ: number = maxZ - minZ;

    // A linear function on a rectangle is reproduced identically by a 2×2 heightfield
    // anchored at `(minX, minZ)`, avoiding catastrophic cancellation in global `originHeight`.
    const evalAnchored = (x: number, z: number): number =>
      a.y + slopeX * (x - a.x) + slopeZ * (z - a.z);

    const height: IAutoMovieSurface["height"] =
      spacingX > 0 && spacingZ > 0 && spacingX < Infinity && spacingZ < Infinity
        ? {
            kind: "heightfield",
            originX: minX,
            originZ: minZ,
            spacingX,
            spacingZ,
            columns: 2,
            rows: 2,
            samples: [
              evalAnchored(minX, minZ),
              evalAnchored(maxX, minZ),
              evalAnchored(minX, maxZ),
              evalAnchored(maxX, maxZ),
            ],
          }
        : {
            kind: "plane",
            originHeight: a.y - slopeX * a.x - slopeZ * a.z,
            slopeX,
            slopeZ,
          };

    const surface: IAutoMovieSurface = {
      id: `bay_${i}`,
      kind: "deck",
      material,
      height,
      polygon: [
        { x: c0x, y: 0, z: c0z },
        { x: c1x, y: 0, z: c1z },
        { x: c2x, y: 0, z: c2z },
        { x: c3x, y: 0, z: c3z },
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

function isFiniteVec3(v: IAutoMovieVector3): boolean {
  return (
    Math.abs(v.x) < Infinity &&
    Math.abs(v.y) < Infinity &&
    Math.abs(v.z) < Infinity
  );
}
