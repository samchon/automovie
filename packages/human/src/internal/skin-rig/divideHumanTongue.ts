import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanTongueLaw } from "./IHumanTongueLaw";

/**
 * Give a tongue as many joints as its length and its bends need.
 *
 * Between two joints the tongue is stiff, so it lies off the arc of a bend. A part of
 * length `s` that turns by `a` radians lies off by `s a / 8` at its middle, and by a
 * share of one over the square of `n` of that when `n` joints divide both. So a joint whose part would lie
 * off by more than `law.sag` at its greatest turn in any one motion becomes several, evenly
 * along its part, each with an equal share of its turns. The bound holds for one motion at
 * its usual strength, neither for a sum of motions nor for a person's own strengths. The first one keeps its name and its slides, and
 * a margin rides on the last one behind it.
 *
 * @param law The tongue's joints and motions.
 * @param length This tongue's length, mm.
 */
export function divideHumanTongue(
  law: IHumanTongueLaw,
  length: number,
): Pick<IHumanTongueLaw, "joints" | "motions"> {
  const chain: readonly IHumanTongueLaw.IJoint[] = law.joints.filter(
    ({ lateral }) => lateral === 0,
  );
  // Keep the maximum of individual turns. Summing fields would size
  // the chain for a different bound and make it depend on author order.
  const turns = new Map(chain.map(({ helper }) => [helper, 0]));
  const helpers = law.motions.map((motion) => {
    const { helper } = motion;
    const before = turns.get(helper);
    if (before !== undefined) {
      const [flexion, abduction] = motion.values;
      turns.set(helper, Math.max(before, AutoMovieGeometryMath.hypot(flexion, abduction)));
    }
    return helper;
  });
  const parts: ReadonlyMap<string, readonly IHumanTongueLaw.IJoint[]> = new Map(
    chain.map((joint, i): [string, readonly IHumanTongueLaw.IJoint[]] => {
      // The last part ends at the tip.
      const end: Pick<IHumanTongueLaw.IJoint, "station" | "vertical"> = chain[i + 1] ?? { station: 0, vertical: 0 };
      const turn: number = turns.get(joint.helper)!;
      const off: number = ((joint.station - end.station) * length * turn * Math.PI) / 180 / 8;
      const count: number = Math.max(1, Math.ceil(Math.sqrt(off / law.sag)));
      return [joint.helper, Array.from({ length: count }, (
        _,
        k,
      ): IHumanTongueLaw.IJoint => ({
        ...joint,
        helper: nameOf(joint.helper, k),
        parent: nameOf(joint.helper, k - 1),
        station: joint.station + (k / count) * (end.station - joint.station),
        vertical: joint.vertical + (k / count) * (end.vertical - joint.vertical),
      }))];
    }),
  );
  return {
    joints: law.joints.flatMap((joint): readonly IHumanTongueLaw.IJoint[] => {
      const carriers: readonly IHumanTongueLaw.IJoint[] = parts.get(joint.parent) ?? [];
      const own: readonly IHumanTongueLaw.IJoint[] | undefined = parts.get(
        joint.helper,
      );
      const carrier: IHumanTongueLaw.IJoint | undefined = own
        ? carriers.at(-1)
        : carrierAt(carriers, joint.station);
      const [first, ...further]: readonly IHumanTongueLaw.IJoint[] = own ?? [joint];
      return [
        { ...first!, parent: carrier?.helper ?? joint.parent },
        ...further,
      ];
    }),
    motions: law.motions.flatMap(
      (motion, index): readonly IHumanTongueLaw.IMotion[] => {
        const own: readonly IHumanTongueLaw.IJoint[] = parts.get(helpers[index]!) ?? [];
        if (own.length < 2) return [motion];
        const [flexion, abduction, twist, x, y, z] = motion.values;
        return own.map(
          ({ helper }, k): IHumanTongueLaw.IMotion => ({
            field: motion.field,
            direction: motion.direction,
            helper,
            values: [
              flexion / own.length,
              abduction / own.length,
              twist / own.length,
              ...(k === 0 ? [x, y, z] as const : [0, 0, 0] as const),
            ],
          }),
        );
      },
    ),
  };
}

/** Stations decrease towards the tip. Keep the last exact tie. */
function carrierAt(
  carriers: readonly IHumanTongueLaw.IJoint[],
  station: number,
): IHumanTongueLaw.IJoint | undefined {
  let low = 0;
  let high = carriers.length;
  while (low + 1 < high) {
    const mid = (low + high) >>> 1;
    if (carriers[mid]!.station >= station) low = mid;
    else high = mid;
  }
  return carriers[low];
}

/** Name of one part of a joint, counted from 0. */
function nameOf(helper: string, part: number): string {
  return part > 0 ? `${helper}${part + 1}` : helper;
}
