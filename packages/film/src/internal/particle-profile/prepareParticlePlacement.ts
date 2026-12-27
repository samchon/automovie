import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieEffectParticle,
  IAutoMovieEffectRecipe,
  IAutoMovieQuaternion,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Bind a camera once, to write where a particle's shape stands: a column-major
 * matrix of 16 numbers that takes shares of its extent to the world.
 *
 * A particle with a rotation of its own keeps it. One that stands along its way
 * has its Y axis on its velocity and its face turned about that axis toward the
 * camera, and is longer by the way of `stretch` seconds. Any other faces the
 * camera, and so does one that stands still or flies along the sight line
 * (`side === 0`, falling back to the unstretched camera-facing basis).
 *
 * @reference [Akenine-Möller, Haines and Hoffman, "Real-Time Rendering"](https://www.realtimerendering.com/):
 *   screen-aligned and velocity-aligned axial billboarding
 */
export function prepareParticlePlacement(
  camera: IAutoMovieResolvedCamera,
  turn: IAutoMovieEffectRecipe.IParticle["turn"],
): (
  particle: IAutoMovieEffectParticle,
  target: { [index: number]: number },
  offset?: number,
) => void {
  const facing: IAxes = axes(camera.rotation);
  const stretch: number | null = turn?.type === "flight" ? turn.stretch : null;
  return (particle, target, offset = 0) => {
    const { position, velocity, size, rotation } = particle;
    let { x, y, z }: IAxes = facing;
    let length: number = size;
    if (rotation !== undefined) ({ x, y, z } = axes(rotation));
    else if (stretch !== null) {
      const speed: number = AutoMovieGeometryMath.hypot(
        velocity.x,
        velocity.y,
        velocity.z,
      );
      const eyeX: number = camera.position.x - position.x;
      const eyeY: number = camera.position.y - position.y;
      const eyeZ: number = camera.position.z - position.z;
      const sideX: number = velocity.y * eyeZ - velocity.z * eyeY;
      const sideY: number = velocity.z * eyeX - velocity.x * eyeZ;
      const sideZ: number = velocity.x * eyeY - velocity.y * eyeX;
      const side: number = AutoMovieGeometryMath.hypot(sideX, sideY, sideZ);
      if (side > 0) {
        x = { x: sideX / side, y: sideY / side, z: sideZ / side };
        y =
          { x: velocity.x / speed, y: velocity.y / speed, z: velocity.z / speed };
        z = {
          x: x.y * y.z - x.z * y.y,
          y: x.z * y.x - x.x * y.z,
          z: x.x * y.y - x.y * y.x,
        };
        length = size + stretch * speed;
      }
    }
    target[offset] = x.x * size;
    target[offset + 1] = x.y * size;
    target[offset + 2] = x.z * size;
    target[offset + 3] = 0;
    target[offset + 4] = y.x * length;
    target[offset + 5] = y.y * length;
    target[offset + 6] = y.z * length;
    target[offset + 7] = 0;
    target[offset + 8] = z.x * size;
    target[offset + 9] = z.y * size;
    target[offset + 10] = z.z * size;
    target[offset + 11] = 0;
    target[offset + 12] = position.x;
    target[offset + 13] = position.y;
    target[offset + 14] = position.z;
    target[offset + 15] = 1;
  };
}

interface IAxes {
  readonly x: IAutoMovieVector3;
  readonly y: IAutoMovieVector3;
  readonly z: IAutoMovieVector3;
}

function axes(rotation: IAutoMovieQuaternion): IAxes {
  // The disc is edge-on when the normal is perpendicular to the sight line.
  // In q Z q*, equal quaternion components cancel exactly at a quarter turn.
  const normal: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    AutoMovieGeometryQuaternion.multiply(rotation, { x: 0, y: 0, z: 1, w: 0 }),
    { x: -rotation.x, y: -rotation.y, z: -rotation.z, w: rotation.w },
  );
  return {
    x: AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 1, y: 0, z: 0 }),
    y: AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 }),
    z: normal,
  };
}
