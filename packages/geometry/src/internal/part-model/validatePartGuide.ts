import type {
  IAutoMovieModelProducts,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { distance, scale, subtract } from "../vectors/vector3";

/**
 * Validate a coaxial or kinematic guide pair across the full stroke of every active joint
 * between the two ports, without introducing a second kinematic owner.
 *
 * For a single hinge between the two ports, computes the exact closed-form maximum
 * separation over the declared travel (including `"endless"`). For multi-joint chains,
 * evaluates combinations across each active joint's extrema and midpoints.
 */
export function validatePartGuide(
  portA: IAutoMovieGeometryPartCompiled.IPort,
  portB: IAutoMovieGeometryPartCompiled.IPort,
  gap: number,
  joints: ReadonlyMap<string, IAutoMovieModelProducts.IJoint>,
  jointHomes: ReadonlyMap<string, number>,
  linkFrames: ReadonlyMap<string, IAutoMovieTransform>,
  linkParents: ReadonlyMap<string, string | null>,
  path: readonly (string | number)[],
  issues: ModelIssues,
): boolean {
  if (gap >= 0 && gap !== Infinity) {
    // Valid nonnegative gap bound.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "gap"],
      `Expected a nonnegative guide gap in metres; received ${gap} m.`,
      gap,
    );
    return false;
  }
  const chainA: string[] = ancestors(portA.link, linkParents);
  const chainB: string[] = ancestors(portB.link, linkParents);
  const setA: ReadonlySet<string> = new Set(chainA);
  let lca: string | null = null;
  for (const link of chainB) {
    if (setA.has(link)) {
      lca = link;
      break;
    }
  }
  const active: string[] = [];
  for (const link of chainA) {
    if (link === lca) break;
    if (joints.has(link)) active.push(link);
  }
  for (const link of chainB) {
    if (link === lca) break;
    if (joints.has(link)) active.push(link);
  }

  let maxSeparation: number = 0;
  if (active.length === 0) {
    maxSeparation = distance(
      portA.restFrame.translation,
      portB.restFrame.translation,
    );
  } else if (active.length === 1) {
    const jointId: string = active[0]!;
    const joint: IAutoMovieModelProducts.IJoint = joints.get(jointId)!;
    const axis = joint.axes[0]!;
    const home: number = jointHomes.get(jointId) ?? 0;
    const jointFrame: IAutoMovieTransform = linkFrames.get(jointId)!;
    const invJoint: IAutoMovieTransform = invertFrame(jointFrame);
    const localA: IAutoMovieVector3 = compose(invJoint, portA.restFrame).translation;
    const localB: IAutoMovieVector3 = compose(invJoint, portB.restFrame).translation;
    const aMoves: boolean = chainA.indexOf(jointId) < chainA.indexOf(lca!);
    const fixedPt: IAutoMovieVector3 = aMoves ? localB : localA;
    const movedPt: IAutoMovieVector3 = aMoves ? localA : localB;
    if (axis.unit === "deg") {
      maxSeparation = exactHingeMaxDistance(
        fixedPt,
        movedPt,
        axis.range,
        home,
      );
    } else {
      const [lo, hi]: readonly [number, number] = axis.range ?? [home, home];
      const dLo: number = distance(
        fixedPt,
        { x: movedPt.x, y: movedPt.y + (lo - home), z: movedPt.z },
      );
      const dHi: number = distance(
        fixedPt,
        { x: movedPt.x, y: movedPt.y + (hi - home), z: movedPt.z },
      );
      maxSeparation = Math.max(dLo, dHi);
    }
  } else {
    const samples: (readonly number[])[] = active.map((id: string): readonly number[] => {
      const joint: IAutoMovieModelProducts.IJoint = joints.get(id)!;
      const axis = joint.axes[0]!;
      const home: number = jointHomes.get(id) ?? 0;
      if (axis.range === null) {
        return [0, 45, 90, 135, 180, 225, 270, 315];
      }
      const [lo, hi]: readonly [number, number] = axis.range;
      return lo === hi
        ? [lo - home]
        : [lo - home, (lo + hi) / 2 - home, hi - home];
    });
    const deltas: Map<string, number> = new Map();
    const visit = (index: number): void => {
      if (index === active.length) {
        const posA: IAutoMovieVector3 = posedPortPoint(
          portA,
          deltas,
          joints,
          linkFrames,
          linkParents,
        );
        const posB: IAutoMovieVector3 = posedPortPoint(
          portB,
          deltas,
          joints,
          linkFrames,
          linkParents,
        );
        const sep: number = distance(posA, posB);
        if (sep > maxSeparation) maxSeparation = sep;
        return;
      }
      const id: string = active[index]!;
      for (const value of samples[index]!) {
        deltas.set(id, value);
        visit(index + 1);
      }
    };
    visit(0);
  }

  const reach: number = Math.max(
    1,
    gap,
    distance(portA.restFrame.translation, { x: 0, y: 0, z: 0 }),
    distance(portB.restFrame.translation, { x: 0, y: 0, z: 0 }),
  );
  if (maxSeparation <= gap + weldDistance(reach)) return true;
  issues.tell(
    "model.assembly",
    "range",
    [...path, "gap"],
    `Guide ports separate by ${maxSeparation} m across stroke, exceeding allowed gap ${gap} m.`,
    maxSeparation,
  );
  return false;
}

function ancestors(
  link: string,
  linkParents: ReadonlyMap<string, string | null>,
): string[] {
  const result: string[] = [];
  for (
    let cursor: string | null | undefined = link;
    cursor !== null && cursor !== undefined;
    cursor = linkParents.get(cursor)
  )
    result.push(cursor);
  return result;
}

/**
 * Exact maximum Euclidean separation between `fixedPt` and `R_y(delta) * movedPt`
 * over `delta = q - home` for `q` in `range` (or full circle when `range === null`).
 */
function exactHingeMaxDistance(
  fixedPt: IAutoMovieVector3,
  movedPt: IAutoMovieVector3,
  range: readonly [number, number] | null,
  home: number,
): number {
  const dy: number = fixedPt.y - movedPt.y;
  const rFixed: number = hypotBinary64(fixedPt.x, fixedPt.z);
  const rMoved: number = hypotBinary64(movedPt.x, movedPt.z);
  if (range === null) {
    const radial: number = rFixed + rMoved;
    return Math.sqrt(dy * dy + radial * radial);
  }
  const dLo: number = range[0] - home;
  const dHi: number = range[1] - home;
  const candidates: number[] = [dLo, 0, dHi].filter(
    (d: number): boolean => d >= dLo && d <= dHi,
  );
  if (rFixed > 0 && rMoved > 0) {
    // Rotating movedPt by +delta about +Y maps (x, z) -> (x cos d + z sin d, -x sin d + z cos d).
    // Separation is maximized when the rotated vector opposes fixedPt in the XZ plane.
    const phiMoved: number = atan2Binary64(movedPt.x, movedPt.z);
    const phiFixed: number = atan2Binary64(fixedPt.x, fixedPt.z);
    const targetDeg: number = ((phiFixed - phiMoved) * (180 / Math.PI)) + 180;
    const baseTurn: number = Math.floor((dLo - targetDeg) / 360);
    for (let k: number = baseTurn; k <= baseTurn + 3; ++k) {
      const deg: number = targetDeg + 360 * k;
      if (deg >= dLo && deg <= dHi) candidates.push(deg);
    }
  }
  const turnY = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  let best: number = 0;
  for (const deg of candidates) {
    const rot = turnY(deg);
    const moved: IAutoMovieTransform = compose(
      { ...identity(), rotation: rot },
      { ...identity(), translation: movedPt },
    );
    const sep: number = distance(fixedPt, moved.translation);
    if (sep > best) best = sep;
  }
  return best;
}

function posedPortPoint(
  port: IAutoMovieGeometryPartCompiled.IPort,
  deltas: ReadonlyMap<string, number>,
  joints: ReadonlyMap<string, IAutoMovieModelProducts.IJoint>,
  linkFrames: ReadonlyMap<string, IAutoMovieTransform>,
  linkParents: ReadonlyMap<string, string | null>,
): IAutoMovieVector3 {
  const chain: string[] = ancestors(port.link, linkParents).reverse();
  let frame: IAutoMovieTransform = identity();
  let previousRest: IAutoMovieTransform = identity();
  for (const link of chain) {
    const rest: IAutoMovieTransform = linkFrames.get(link)!;
    const step: IAutoMovieTransform = compose(invertFrame(previousRest), rest);
    frame = compose(frame, step);
    const joint: IAutoMovieModelProducts.IJoint | undefined = joints.get(link);
    const delta: number = deltas.get(link) ?? 0;
    if (joint && delta !== 0) {
      const axis = joint.axes[0]!;
      const offset: IAutoMovieTransform =
        axis.unit === "deg"
          ? { ...identity(), rotation: prepareAxisAngle(axis.direction)(delta) }
          : { ...identity(), translation: scale(axis.direction, delta) };
      frame = compose(frame, offset);
    }
    previousRest = rest;
  }
  const world: IAutoMovieTransform = compose(frame, port.frame);
  return subtract(world.translation, { x: 0, y: 0, z: 0 });
}
