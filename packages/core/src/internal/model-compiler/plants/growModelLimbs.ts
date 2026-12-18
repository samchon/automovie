import type {
  IAutoMovieModelShapeGrowth,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { mixSeed } from "../../numeric-seeds/seedMixing/mixSeed";
import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { multiply } from "../../rotation/quaternion/multiply";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { cross, normalize } from "../../vectors/vector3";
import type { IModelGrownLimb } from "./IModelGrownLimb";
import type { IModelGrowth } from "./IModelGrowth";
import { MODEL_PLANT_TRIANGLES } from "./MODEL_PLANT_TRIANGLES";
import { prepareModelDraw } from "./prepareModelDraw";
import type { IModelShoot } from "./IModelShoot";
import { spreadModelShoots } from "./spreadModelShoots";

/** A limb whose growth waits. */
interface ISeedling extends Pick<IModelGrownLimb, "key" | "parent" | "level" | "sides"> {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  length: number;
  radius: number;
  sections: number;
}

/**
 * Grow the limbs of a plant, in the order of their levels.
 *
 * `#growBranch` of ez-tree `dcf309bd86` (`src/lib/tree.js`), whose presets in
 * `src/lib/presets` fit it: each section turns by a chance that grows as the limb
 * thins, then about itself, then toward the pull. A `fork` limb carries on as one
 * of the next level; a `leader` runs out to a point and bears shorter limbs
 * toward it. The grown plant is then stretched to its height, width and radius.
 *
 * Here each limb draws from a stream of its own path, so one limb's draws never
 * move another's.
 *
 * @throws {Error} If a size or count is invalid, a limb is thicker than what
 *   bears it, or the wood takes more than {@link MODEL_PLANT_TRIANGLES}.
 */
export function growModelLimbs(
  shape: IAutoMovieModelShapeGrowth,
): IModelGrowth {
  const { levels, habit, pull } = shape;
  admit(shape);
  const trunk: IAutoMovieModelShapeGrowth.ILevel = levels[0]!;
  const target: IAutoMovieVector3 | null =
    pull === undefined ? null : normalize(pull.direction);
  const queue: ISeedling[] = [
    {
      key: 0,
      parent: null,
      level: 0,
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      length: trunk.length,
      radius: trunk.radius,
      sections: trunk.sections,
      sides: trunk.sides,
    },
  ];
  const limbs: IModelGrownLimb[] = [];
  let triangles: number = 0;
  // The queue grows while it is read.
  for (const { key, parent, level, sides, sections, length, radius, ...base } of queue) {
    triangles += 2 * sides * sections + 2 * (sides - 2);
    if (triangles > MODEL_PLANT_TRIANGLES)
      throw new Error(`its wood takes more than ${MODEL_PLANT_TRIANGLES} triangles`);
    const { taper, gnarl, twist, bears }: IAutoMovieModelShapeGrowth.ILevel = levels[level]!;
    const last: boolean = level === levels.length - 1;
    const draw: () => number = prepareModelDraw(shape.seed, key);
    const rings: IModelGrownLimb.IRing[] = [];
    let { position, rotation } = base;
    for (let i: number = 0; ; ++i) {
      const along: number = i / sections;
      const size: number =
        last && i === sections
          ? TIP
          : Math.max(TIP, radius * (1 - (habit === "leader" ? 1 : taper) * along));
      rings.push({ position, rotation, radius: size });
      if (i === sections) break;
      const step: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: length / sections, z: 0 });
      position = { x: position.x + step.x, y: position.y + step.y, z: position.z + step.z };
      const turn = (): number => gnarl * Math.max(1, 1 / Math.sqrt(size)) * (2 * draw() - 1);
      rotation = multiply(
        multiply(axisAngle(X, turn()), rotation),
        multiply(axisAngle(Z, turn()), axisAngle(Y, twist)),
      );
      if (target !== null) rotation = lean(rotation, target, pull!.strength / size);
    }
    const carried: number | null = habit === "fork" && !last ? mixSeed(1, key) : null;
    limbs.push({ key, parent, level, sides, rings, next: carried });
    if (last) continue;
    const next: IAutoMovieModelShapeGrowth.ILevel = levels[level + 1]!;
    const end: IModelGrownLimb.IRing = rings[sections]!;
    if (carried !== null)
      queue.push({
        ...end,
        key: carried,
        parent: key,
        level: level + 1,
        length: next.length,
        sections,
        sides,
      });
    if (bears === undefined) continue;
    spreadModelShoots(draw, rings, bears).forEach((shoot: IModelShoot, i: number): void => {
      queue.push({
        key: mixSeed(i + 2, key),
        parent: key,
        level: level + 1,
        position: shoot.position,
        rotation: multiply(
          shoot.rotation,
          multiply(axisAngle(Y, shoot.turn), axisAngle(X, bears.angle)),
        ),
        length: next.length * (habit === "leader" ? 1 - shoot.at : 1),
        radius: next.radius * shoot.radius,
        sections: next.sections,
        sides: next.sides,
      });
    });
  }
  return fit(limbs, shape);
}

/** Turn a limb toward a direction, at most all the way to or from it. */
function lean(
  rotation: IAutoMovieQuaternion,
  target: IAutoMovieVector3,
  degrees: number,
): IAutoMovieQuaternion {
  const up: IAutoMovieVector3 = rotateVector(rotation, Y);
  const axis: IAutoMovieVector3 = cross(up, target);
  const sine: number = Math.hypot(axis.x, axis.y, axis.z);
  if (sine <= ALIGNED) return rotation;
  const cosine: number = up.x * target.x + up.y * target.y + up.z * target.z;
  const full: number = (Math.atan2(sine, cosine) * 180) / Math.PI;
  return multiply(
    axisAngle(
      { x: axis.x / sine, y: axis.y / sine, z: axis.z / sine },
      Math.max(-full, Math.min(full, degrees)),
    ),
    rotation,
  );
}

/** Stretch the grown limbs to the stated height, width and radius. */
function fit(
  limbs: readonly IModelGrownLimb[],
  { height, width, radius, levels }: IAutoMovieModelShapeGrowth,
): IModelGrowth {
  let top: number = 0;
  let reach: number = 0;
  for (const { rings } of limbs)
    for (const { position } of rings) {
      top = Math.max(top, position.y);
      reach = Math.max(reach, Math.hypot(position.x, position.z));
    }
  if (!(top > 0)) throw new Error("it grows no height");
  if (width !== undefined && reach === 0)
    throw new Error("it grows straight up, so it has no width to stretch");
  const up: number = height / top;
  const out: number = width === undefined ? up : width / (2 * reach);
  const round: number = radius / levels[0]!.radius;
  return {
    limbs: limbs.map(
      (limb: IModelGrownLimb): IModelGrownLimb => ({
        ...limb,
        rings: limb.rings.map(
          ({ position, rotation, radius: size }): IModelGrownLimb.IRing => ({
            position: { x: position.x * out, y: position.y * up, z: position.z * out },
            rotation,
            radius: size * round,
          }),
        ),
      }),
    ),
    scale: up,
  };
}

/** Refuse sizes and counts that grow nothing. */
function admit({ height, width, radius, levels, pull }: IAutoMovieModelShapeGrowth): void {
  const sizes: [string, number][] = [
    ["height", height],
    ["radius", radius],
    ["width", width ?? 1],
  ];
  if (levels.length === 0) throw new Error("it has no level");
  levels.forEach((level: IAutoMovieModelShapeGrowth.ILevel, i: number): void => {
    sizes.push([`level ${i} length`, level.length], [`level ${i} radius`, level.radius]);
    if (i > 0 && level.radius > 1)
      throw new Error(`its level ${i} is ${level.radius} times as thick as what bears it`);
    if (!(level.taper >= 0 && level.taper <= 1))
      throw new Error(`its level ${i} loses ${level.taper} of its radius`);
    if (!Number.isFinite(level.gnarl) || !Number.isFinite(level.twist))
      throw new Error(`its level ${i} turns by no angle`);
    if (!Number.isInteger(level.sections) || level.sections < 1)
      throw new Error(`its level ${i} has ${level.sections} sections`);
    if (!Number.isInteger(level.sides) || level.sides < 3)
      throw new Error(`its level ${i} has ${level.sides} sides`);
    if (level.bears !== undefined && i === levels.length - 1)
      throw new Error(`its level ${i} is the last and bears limbs of none`);
  });
  for (const [name, size] of sizes)
    if (!(size > 0 && size < Infinity))
      throw new Error(`its ${name} of ${size} is no positive length`);
  if (
    pull !== undefined &&
    !(Math.hypot(pull.direction.x, pull.direction.y, pull.direction.z) > 0 &&
      Number.isFinite(pull.strength))
  )
    throw new Error("its pull has no direction or strength");
}

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** Radius where a limb runs out, in the preset's unit: ez-tree's own. */
const TIP: number = 0.001;

/** Sine under which a limb already points along the pull: ez-tree's own. */
const ALIGNED: number = 1e-6;
