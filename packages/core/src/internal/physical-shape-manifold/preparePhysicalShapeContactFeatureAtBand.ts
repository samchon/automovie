import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";

export function preparePhysicalShapeContactFeatureAtBand(
  shape: IAutoMoviePhysicalShape,
): (
  pose: IAutoMovieRigidTransform,
  direction: IAutoMovieVector3,
  band: number,
) => IAutoMovieVector3[] {
  // The core's points in the shape's frame; a sphere's is its centre.
  let locals: readonly IAutoMovieVector3[] | undefined;
  let radius: number = 0;
  if (shape.kind === "sphere") radius = shape.radius;
  else if (shape.kind === "capsule") {
    locals = [
      { x: 0, y: shape.halfLength, z: 0 },
      { x: 0, y: -shape.halfLength, z: 0 },
    ];
    radius = shape.radius;
  } else if (shape.kind === "box") {
    const { halfExtents } = shape;
    locals = [-1, 1].flatMap((x) =>
      [-1, 1].flatMap((y) =>
        [-1, 1].map(
          (z): IAutoMovieVector3 => ({
            x: x * halfExtents.x,
            y: y * halfExtents.y,
            z: z * halfExtents.z,
          }),
        ),
      ),
    );
  } else if (shape.kind === "hull") locals = shape.points;
  else {
    shape satisfies never;
    throw new Error("Unknown physical shape kind");
  }
  const { transform } = shape;
  const tpos: IAutoMovieVector3 = transform.position;
  const trot: IAutoMovieQuaternion = transform.rotation;
  const swept: number = radius;
  const points: readonly IAutoMovieVector3[] | undefined = locals;
  const identityTransform: boolean =
    tpos.x === 0 &&
    tpos.y === 0 &&
    tpos.z === 0 &&
    trot.x === 0 &&
    trot.y === 0 &&
    trot.z === 0 &&
    trot.w === 1;

  return (
    pose: IAutoMovieRigidTransform,
    direction: IAutoMovieVector3,
    band: number,
  ): IAutoMovieVector3[] => {
    const pr: IAutoMovieQuaternion = pose.rotation;
    let qx: number;
    let qy: number;
    let qz: number;
    let qw: number;
    let cx: number;
    let cy: number;
    let cz: number;
    if (identityTransform) {
      qx = pr.x;
      qy = pr.y;
      qz = pr.z;
      qw = pr.w;
      cx = pose.position.x;
      cy = pose.position.y;
      cz = pose.position.z;
    } else {
      qx = pr.w * trot.x + pr.x * trot.w + pr.y * trot.z - pr.z * trot.y;
      qy = pr.w * trot.y - pr.x * trot.z + pr.y * trot.w + pr.z * trot.x;
      qz = pr.w * trot.z + pr.x * trot.y - pr.y * trot.x + pr.z * trot.w;
      qw = pr.w * trot.w - pr.x * trot.x - pr.y * trot.y - pr.z * trot.z;
      const off: IAutoMovieVector3 = rotateVector(pr, tpos);
      cx = pose.position.x + off.x;
      cy = pose.position.y + off.y;
      cz = pose.position.z + off.z;
    }

    const dx: number = direction.x;
    const dy: number = direction.y;
    const dz: number = direction.z;

    if (points === undefined) {
      return [
        {
          x: cx + dx * swept,
          y: cy + dy * swept,
          z: cz + dz * swept,
        },
      ];
    }

    const n: number = points.length;
    const xs: number[] = new Array<number>(n);
    const ys: number[] = new Array<number>(n);
    const zs: number[] = new Array<number>(n);
    const levels: number[] = new Array<number>(n);
    let reach: number = -Infinity;
    for (let i: number = 0; i < n; ++i) {
      const local: IAutoMovieVector3 = points[i]!;
      const vx: number = local.x;
      const vy: number = local.y;
      const vz: number = local.z;
      const tx: number = 2 * (qy * vz - qz * vy);
      const ty: number = 2 * (qz * vx - qx * vz);
      const tz: number = 2 * (qx * vy - qy * vx);
      let rx: number = vx + qw * tx + (qy * tz - qz * ty);
      let ry: number = vy + qw * ty + (qz * tx - qx * tz);
      let rz: number = vz + qw * tz + (qx * ty - qy * tx);
      if (
        !(
          Math.abs(rx) < Infinity &&
          Math.abs(ry) < Infinity &&
          Math.abs(rz) < Infinity
        )
      ) {
        const recovered: IAutoMovieVector3 = rotateVector(
          { x: qx, y: qy, z: qz, w: qw },
          local,
        );
        rx = recovered.x;
        ry = recovered.y;
        rz = recovered.z;
      }
      const px: number = cx + rx;
      const py: number = cy + ry;
      const pz: number = cz + rz;
      xs[i] = px;
      ys[i] = py;
      zs[i] = pz;
      const level: number = px * dx + py * dy + pz * dz;
      levels[i] = level;
      if (level > reach) reach = level;
    }

    const threshold: number = reach - band;
    const result: IAutoMovieVector3[] = [];
    if (swept === 0) {
      for (let i: number = 0; i < n; ++i)
        if (levels[i]! >= threshold)
          result.push({ x: xs[i]!, y: ys[i]!, z: zs[i]! });
    } else {
      const wx: number = dx * swept;
      const wy: number = dy * swept;
      const wz: number = dz * swept;
      for (let i: number = 0; i < n; ++i)
        if (levels[i]! >= threshold)
          result.push({ x: xs[i]! + wx, y: ys[i]! + wy, z: zs[i]! + wz });
    }
    return result;
  };
}
