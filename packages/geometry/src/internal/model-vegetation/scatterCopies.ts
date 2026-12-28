import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapePattern,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import {
  multiply,
  prepareAxisAngle,
  rotateVector,
} from "../rotation/quaternion";
import { add } from "../vectors/vector3/add";
import { foliagePlacement } from "./foliagePlacement";

/**
 * Where each copy of a scattered element stands and how it differs, whatever the
 * element is. A copy reads its own block of seven draws, so its variation does not
 * depend on the others.
 */
export function scatterCopies(
  id: string, { seed, place, vary }: Pick<IAutoMovieModelShapePattern.IScatter, "seed" | "place" | "vary">, area: number,
  part: (name: string) => IModelPlacement, anchor: (
    a: IAutoMovieModelAnchor,
  ) => IAutoMovieTransform,
  tell?: (reason: string) => void,
): {
  frame: IAutoMovieTransform; count: number; unit: number;
  read: (index: number) => {
    origin: IAutoMovieVector3; rotation: IAutoMovieQuaternion; size: number; bend: number; tone: number;
  };
} {
  const { frame, count, unit, read } = foliagePlacement(
    place,
    area,
    part,
    anchor,
    tell,
  );
  if (!Number.isInteger(count) || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff ||
    (vary?.tone ??
      0) < 0 || (vary?.tone ??
      0) > 1 || (vary?.size ??
      0) < 0 || (vary?.size ??
      0) >= 1 ||
    (vary?.bend ?? 0) < 0 || (vary?.turn ?? 0) < 0 || (vary?.pitch ?? 0) < 0)
    throw new RangeError("Invalid count, seed or variation of scattered copies");
  const random = createRandom(deriveSeed(String(seed), "foliage", id));
  const yaw = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const tilt = prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const varySize: number = vary?.size ?? 0;
  const varyBend: number = vary?.bend ?? 0;
  const varyPitch: number = vary?.pitch ?? 0;
  const varyTurn: number = vary?.turn ?? 0;
  const varyTone: number = vary?.tone ?? 0;
  return {
    frame,
    count,
    unit,
    read(i) {
      const base: number = 7 * i;
      const sample = read(i, random.float(base), random.float(base + 1));
      const sizeDelta: number = varySize ? (2 * random.float(base + 2) - 1) * varySize : 0;
      const bend: number = varyBend ? (2 * random.float(base + 3) - 1) * varyBend : 0;
      const pitchDelta: number = varyPitch ? (2 * random.float(base + 4) - 1) * varyPitch : 0;
      const turnDelta: number = varyTurn ? (2 * random.float(base + 5) - 1) * varyTurn : 0;
      const size: number = unit * sample.size * (1 + sizeDelta);
      const pitch = tilt(sample.pitch + pitchDelta);
      const direction = multiply(
        sample.frame.rotation,
        yaw(sample.turn + turnDelta),
      );
      const origin: IAutoMovieVector3 = sample.radius
        ? add(
            sample.frame.translation,
            rotateVector(direction, { x: 0, y: 0, z: sample.radius }),
          )
        : sample.frame.translation;
      return {
        origin,
        rotation: multiply(direction, pitch),
        size,
        bend,
        tone: varyTone ? 1 - varyTone * random.float(base + 6) : 1,
      };
    },
  };
}
