import type {
  IAutoMovieModelShapePattern,
  IAutoMovieQuaternion,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";
import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import { identity, of } from "../rigid-transforms/transform";
import * as quaternion from "../rotation/quaternion";
import {
  add,
  cross,
  dot,
  length,
  normalize,
  scale,
} from "../vectors/vector3";
import type { IGrownLimb } from "./IGrownLimb";
import type { IGrowthRule } from "./IGrowthRule";
import { growthRoots } from "./growthRoots";
import { slerpQuaternion } from "./slerpQuaternion";

/**
 * Grow the limbs of a rule without `growthFaults`, each after what bears it and the
 * ones nearer the origin first, so a stated most leaves out the finest.
 *
 * The rule is a parametric, stochastic L-system: a kind of limb is a symbol, its size
 * the parameter that it passes on, and what it bears the rule that rewrites it. Each
 * limb draws from a stream of its address.
 *
 * @reference [Prusinkiewicz and Lindenmayer 1990](http://algorithmicbotany.org/papers/abop/abop.pdf): the grammar with parameters
 * @reference [ez-tree](https://github.com/dgreenheck/ez-tree): section frames, taper, pull and the seeded places of limbs
 * @reference [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree): a stream for each branch
 */
export function growLimbs(rule: IGrowthRule): growLimbs.IGrown {
  const { seed, limbs, pull, radius: base, rounds, least = 0, most = Infinity, age } = rule;
  const target: IAutoMovieVector3 | undefined = pull &&
    normalize(pull.direction);
  const wood: IGrownLimb[] = [];
  const pending: IBud[] = [];
  let sections: number = 0;
  let missed: string | null = null;
  let pointed: number = 0;

  bear(growthRoots(rule), {
    id: null,
    key: deriveSeed(String(seed), "growth"),
    index: -1,
    depth: -1,
    size: 1,
    at: () => ({ ...identity(), radius: base, address: 0 }),
  });
  for (let next: number = 0; next < pending.length; ++next) {
    const bud: IBud = pending[next]!;
    const limb: IAutoMovieModelShapePattern.IRoundLimb = limbs[bud.limb]!;
    sections += limb.sections;
    if (sections > most) {
      missed = bud.id;
      break;
    }
    const rows: IGrownLimb.IRow[] = layRows(bud, limb);
    const index: number = wood.push({
      id: bud.id,
      limb: bud.limb,
      depth: bud.depth,
      parent: bud.parent,
      at: bud.address,
      key: bud.key,
      rows,
      length: bud.length,
      cut: false,
    }) - 1;
    if (limb.bears && bud.depth + 1 < rounds)
      bear(limb.bears, {
        id: bud.id,
        key: bud.key,
        index,
        depth: bud.depth,
        size: bud.size,
        at: (share) => {
          const address: number = share * limb.sections;
          const from: number = Math.min(Math.floor(address), limb.sections - 1);
          const a: IGrownLimb.IRow = rows[from]!;
          const b: IGrownLimb.IRow = rows[from + 1]!;
          const t: number = address - from;
          // A limb that carries this one on begins at the very numbers of its end.
          if (t === 1) return { ...b, address };
          return {
            translation: {
              x: a.translation.x + (b.translation.x - a.translation.x) * t,
              y: a.translation.y + (b.translation.y - a.translation.y) * t,
              z: a.translation.z + (b.translation.z - a.translation.z) * t,
            },
            rotation: slerpQuaternion(a.rotation, b.rotation, t),
            radius: a.radius + (b.radius - a.radius) * t,
            address,
          };
        },
      });
  }
  return { wood, missed, pointed };

  /** How much of its length a limb has at this age. */
  function extension(depth: number): number {
    if (!age) return 1;
    return Math.max(
      0,
      Math.min(
        1,
        (age.stage - age.onset * depth) / (1 - age.onset * (rounds - 1)),
      ),
    );
  }

  /** The buds of all that one limb, or the origin, bears. */
  function bear(
    bearings: readonly IAutoMovieModelShapePattern.IBearing[],
    owner: IOwner,
  ): void {
    const depth: number = owner.depth + 1;
    const extended: number = extension(depth);
    if (extended === 0) return;
    for (const [order, bearing] of bearings.entries()) {
      const { limb, count = 1, start = 0, end = 1, angle = 0, radius = 1, size = 1, shorter = 0, around, chance, vary } = bearing;
      const name: string = bearing.id ?? String(order);
      const random: IAutoMovieRandom = createRandom(
        deriveSeed(owner.key, name),
      );
      let draw: number = 0;
      const signed = (amount: number | undefined): number =>
        amount ? (2 * random.float(draw++) - 1) * amount : 0;
      const azimuth: number = around ? 0 : random.float(draw++);
      // The sectors round the limb that are still free, where one was moved.
      const moved: Map<number, number> = new Map();
      for (let i: number = 0; i < count; ++i) {
        // Every bud takes a section, so no more of them than the most can grow.
        if (pending.length > most) return;
        let share: number;
        let turn: number;
        if (around) {
          share =
            count === 1 ? start : start + (end - start) * (i / (count - 1));
          turn = around.from + around.step * i;
        } else {
          const j: number = i + Math.floor(random.float(draw++) * (count - i));
          const sector: number = moved.get(j) ?? j;
          moved.set(j, moved.get(i) ?? i);
          share = start + (end - start) * ((i + random.float(draw++)) / count);
          turn =
            360 * (azimuth +
            (sector + random.float(draw++) -
            0.5) / count);
        }
        const grows: boolean = chance === undefined ||
          random.float(draw++) < chance;
        const larger: number = 1 + signed(vary?.size);
        const lean: number = angle + signed(vary?.angle);
        turn += signed(vary?.turn);
        const own: number = owner.size *
          size *
          larger *
          (owner.id === null ? 1 : 1 - shorter * share);
        const reach: number = limbs[limb]!.length * own;
        if (!grows || reach <= 0 || reach < least) continue;
        const foot: IFoot = owner.at(share);
        if (foot.radius <= 0) {
          ++pointed;
          continue;
        }
        const address: string = count === 1 ? name : `${name}.${i}`;
        pending.push({
          id: owner.id === null ? address : `${owner.id}/${address}`,
          key: deriveSeed(owner.key, name, String(i)),
          limb,
          depth,
          parent: owner.index,
          address: foot.address,
          translation: foot.translation,
          rotation: quaternion.multiply(foot.rotation, quaternion.multiply(yaw(turn), pitch(lean))),
          radius: foot.radius * radius,
          size: own,
          length: reach * extended,
        });
      }
    }
  }

  /** Lay a limb's sections, each turned from the last by its gnarl, its twist and the pull. */
  function layRows(
    bud: IBud,
    limb: IAutoMovieModelShapePattern.ILimb,
  ): IGrownLimb.IRow[] {
    let { translation, rotation } = bud;
    let draw: number = 0;
    const random: IAutoMovieRandom = createRandom(bud.key);
    const sections: number = limb.sections;
    const stepLength: number = bud.length / sections;
    const twist: number = limb.twist;
    const twistQ: IAutoMovieQuaternion | null = twist ? yaw(twist) : null;
    const gnarl: number = limb.gnarl;
    const rows: IGrownLimb.IRow[] = [];
    for (let i: number = 0; i <= sections; ++i) {
      const radius: number = bud.radius *
        (1 -
        limb.taper * (i /
        sections));
      rows.push({ ...of(translation, rotation), radius });
      if (i === sections) break;
      translation =
        add(translation, scale(quaternion.rotateVector(rotation, UP), stepLength));
      if (gnarl) {
        const wander: number = gnarl * Math.max(1, 1 / Math.sqrt(radius));
        const x: number = (2 * random.float(draw++) - 1) * wander;
        const z: number = (2 * random.float(draw++) - 1) * wander;
        const bent: IAutoMovieQuaternion = quaternion.multiply(pitch(x), roll(z));
        rotation = quaternion.normalize(
          quaternion.multiply(rotation, twistQ ? quaternion.multiply(bent, twistQ) : bent),
        );
      } else {
        draw += 2;
        if (twistQ) rotation = quaternion.normalize(quaternion.multiply(rotation, twistQ));
      }
      if (!target || !pull) continue;
      const direction: IAutoMovieVector3 = quaternion.rotateVector(rotation, UP);
      const axis: IAutoMovieVector3 = cross(direction, target);
      const sine: number = length(axis);
      if (sine <= 0) continue;
      const turn: number = atan2Binary64(sine, dot(direction, target)) *
        (180 /
        Math.PI);
      const step: number = Math.max(
        -turn,
        Math.min(turn, pull.strength / radius),
      );
      if (!step) continue;
      writeSineCosine((step * quaternion.DEG2RAD) / 2, PULL_SC, 0);
      const s: number = PULL_SC[0]! / sine;
      const pullQ: IAutoMovieQuaternion = {
        x: axis.x * s,
        y: axis.y * s,
        z: axis.z * s,
        w: PULL_SC[1]!,
      };
      rotation = quaternion.normalize(quaternion.multiply(pullQ, rotation));
    }
    return rows;
  }
}
export namespace growLimbs {
  /** What grew and what did not. */
  export interface IGrown {
    readonly wood: readonly IGrownLimb[];

    /** Address of the first limb that the stated most leaves out, or null. */
    readonly missed: string | null;

    /** Limbs that would stand on the point another one runs out to, which bears none. */
    readonly pointed: number;
  }
}

/** A limb, or the origin, that bears others. */
interface IOwner {
  /** Its address, null for the origin. */
  readonly id: string | null;
  readonly key: string;
  readonly index: number;
  readonly depth: number;
  readonly size: number;
  readonly at: (share: number) => IFoot;
}

/** A place on a limb. */
interface IFoot {
  readonly translation: IAutoMovieVector3;
  readonly rotation: IAutoMovieQuaternion;
  readonly radius: number;

  /** Sections from its base. */
  readonly address: number;
}

/** A limb that has not grown yet. */
interface IBud extends IFoot {
  readonly id: string;
  readonly key: string;
  readonly limb: string;
  readonly depth: number;
  readonly parent: number;
  readonly size: number;
  readonly length: number;
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const PULL_SC: Float64Array = new Float64Array(2);
const yaw = quaternion.prepareAxisAngle(UP);
const pitch = quaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const roll = quaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
