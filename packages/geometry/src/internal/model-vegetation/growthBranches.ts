import type { IAutoMovieTransform } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import { identity, of } from "../rigid-transforms/transform";
import {
  multiply,
  prepareAxisAngle,
  prepareFromEuler,
  prepareSlerp,
  rotateVector,
  normalize as unit,
} from "../rotation/quaternion";
import {
  add,
  cross,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { IGrowthRule } from "./IGrowthRule";

// ez-tree dcf309bd86 src/lib/tree.js:297-421,435-505 (section frames, taper, pull and
// stratified branch bearings). Use independent branch streams as in ProcThreeTree
// 68fe2ed src/grow.js. Each authored level owns its sections and its length.
export function growthBranches({ seed, levels, habit, pull }: IGrowthRule): {
  level: number; rows: (IAutoMovieTransform & { radius: number })[];
}[] {
  const up = { x: 0, y: 1, z: 0 };
  const yaw = prepareAxisAngle(up);
  const pitch = prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const target = pull && normalize(pull.direction);
  const euler = prepareFromEuler();
  const wood: ReturnType<typeof growthBranches> = [];
  let pending = [
    {
      ...identity(),
      radius: levels[0]!.radius,
      length: levels[0]!.length,
      key: deriveSeed(String(seed), "growth"),
    },
  ];
  for (const [level, limb] of levels.entries()) {
    const next: typeof pending = [];
    const child = levels[level + 1];
    for (const start of pending) {
      let { translation, rotation } = start;
      let draw: number = 0;
      const random = createRandom(start.key);
      const rows: (IAutoMovieTransform & { radius: number })[] = [];
      wood.push({ level, rows });
      for (let i: number = 0; i <= limb.sections; ++i) {
        const share = i / limb.sections;
        const radius = start.radius *
          (1 -
          (habit === "leader" ? 1 : limb.taper) * share);
        rows.push({ ...of(translation, rotation), radius });
        if (i === limb.sections) break;
        if (radius <= 0)
          throw new RangeError("A growing section lost its radius");
        translation =
          add(translation, scale(rotateVector(rotation, up), start.length / limb.sections));
        const wander = limb.gnarl * Math.max(1, 1 / Math.sqrt(radius));
        const x = (2 * random.float(draw++) - 1) * wander;
        const z = (2 * random.float(draw++) - 1) * wander;
        rotation =
          unit(multiply(rotation, euler({ x, y: limb.twist, z, order: "XZY" })));
        if (target && pull) {
          const direction = rotateVector(rotation, up);
          const axis = cross(direction, target);
          const sine = length(axis);
          if (sine > 0) {
            const turn = atan2Binary64(sine, dot(direction, target)) *
              (180 /
              Math.PI);
            const step = Math.max(
              -turn,
              Math.min(turn, pull.strength / radius),
            );
            rotation = unit(multiply(prepareAxisAngle(axis)(step), rotation));
          }
        }
      }
      if (!child) continue;
      if (habit === "fork")
        next.push({ ...rows.at(-1)!, length: child.length, key: deriveSeed(start.key, "tip") });
      const bearing = limb.bears;
      if (!bearing?.count) continue;
      const { count, angle } = bearing;
      const azimuth = random.float(draw++);
      const slots = Array.from({ length: count }, (_, i) => i);
      const tilt = pitch(angle);
      for (let i: number = 0; i < count; ++i) {
        const j = i + Math.floor(random.float(draw++) * (count - i));
        const slot = slots[j]!;
        slots[j] = slots[i]!;
        const at = bearing.start +
          (1 -
          bearing.start) * ((i +
          random.float(draw++)) /
          count);
        const address = at * limb.sections;
        const index = Math.min(Math.floor(address), limb.sections - 1);
        const a = rows[index]!;
        const b = rows[index + 1]!;
        const t = address - index;
        const turn = yaw(
          360 * (azimuth + (slot + random.float(draw++) - 0.5) / count),
        );
        next.push({
          key: deriveSeed(start.key, String(i)),
          ...of(add(a.translation, scale(subtract(b.translation, a.translation), t)),
            multiply(prepareSlerp(a.rotation, b.rotation)(t), multiply(turn, tilt))),
          length: child.length * (habit === "leader" ? 1 - at : 1),
          radius: child.radius * (a.radius + (b.radius - a.radius) * t),
        });
      }
    }
    pending = next;
  }
  return wood;
}
