import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelLoad } from "./IModelLoad";
import { averageModelPoints } from "./averageModelPoints";

/** A measured plane the centre of mass lies in. */
export interface IModelBalance {
  /** Ids of the parts and lines of one group. */
  readonly against: ReadonlySet<string>;

  /** Signed distance of a point from the plane, metres. */
  readonly distance: (point: IAutoMovieVector3) => number;

  /** Moment of the nested models' masses about the plane, kg m. */
  readonly moment: number;
}

/**
 * Divide a stated total over the parts and lines that carry it.
 *
 * A stated mass stays as stated, and the rest is scaled to what it leaves, as
 * `mj_setTotalmass` of MuJoCo `da8449a12f`
 * (`src/engine/engine_support.c`) scales every mass to a stated total. A group
 * divides by its shares, or by volume times density.
 *
 * With a balance, the two groups' masses follow from the combined centre of
 * `SpatialInertia::operator+=` of Drake `a09e1934c7`
 * (`multibody/tree/spatial_inertia.cc`), solved for the masses.
 *
 * @returns Kilograms by id.
 * @throws {Error} If the stated values contradict the total or the balance.
 */
export function divideModelMass(
  loads: readonly IModelLoad[],
  total: number,
  balance: IModelBalance | null,
): Map<string, number> {
  const masses: Map<string, number> = new Map();
  const groups: IModelLoad[][] = (
    balance === null
      ? [loads]
      : [
          loads.filter(({ id }: IModelLoad) => balance.against.has(id)),
          loads.filter(({ id }: IModelLoad) => !balance.against.has(id)),
        ]
  ).map((group: readonly IModelLoad[]): IModelLoad[] => {
    const open: IModelLoad[] = group.filter((load: IModelLoad): boolean => {
      if (load.solids.length !== 0 && load.mass === null) return true;
      masses.set(load.id, load.mass ?? 0);
      return false;
    });
    const shared: IModelLoad[] = open.filter(
      ({ share }: IModelLoad): boolean => share !== null,
    );
    if (shared.length !== 0 && shared.length !== open.length)
      throw new Error(
        `"${shared[0]!.id}" states a share and "${open.find(({ share }: IModelLoad): boolean => share === null)!.id}" states neither a share nor a mass`,
      );
    return open;
  });

  let stated: number = 0;
  for (const mass of masses.values()) stated += mass;
  const left: number = total - stated;
  // The rounding of a sum of m terms: gamma_m times the sum of their
  // magnitudes (Higham, Accuracy and Stability of Numerical Algorithms, 3.1).
  const rounding: number =
    (masses.size + 1) * Number.EPSILON * (total + stated);
  if (left < -rounding)
    throw new Error(
      `the stated masses add up to ${stated} kg of a total of ${total} kg`,
    );
  const rest: number = left <= rounding ? 0 : left;
  const portions: number[] = groups.map(
    (group: IModelLoad[]): number => {
      let portion: number = 0;
      for (const load of group) portion += load.share ?? load.weight;
      return portion;
    },
  );
  if (rest === 0 && total > 0 && portions.some((portion) => portion > 0))
    throw new Error(
      `the stated masses leave nothing of ${total} kg for ${groups
        .flat()
        .map(({ id }: IModelLoad): string => `"${id}"`)
        .join(", ")}`,
    );
  if (rest > 0 && portions.every((portion) => portion === 0))
    throw new Error(
      `the stated masses add up to ${stated} kg of a total of ${total} kg and no other part carries the rest`,
    );

  const parts: number[] =
    balance === null ? [rest] : balanced(groups, portions, rest, balance);
  for (const [i, group] of groups.entries())
    for (const load of group)
      masses.set(
        load.id,
        portions[i] === 0
          ? 0
          : parts[i]! * ((load.share ?? load.weight) / portions[i]!),
      );
  return masses;

  /** The two groups' masses that put the model's centre on the plane. */
  function balanced(
    [against, others]: readonly IModelLoad[][],
    portions: readonly number[],
    rest: number,
    { distance, moment }: IModelBalance,
  ): number[] {
    if (portions.some((portion: number): boolean => portion === 0))
      throw new Error(
        "a balance needs a part without a stated mass on each side of it",
      );
    let fixed: number = moment;
    for (const load of loads)
      fixed += (masses.get(load.id) ?? 0) * distance(load.centre);
    const [a, b]: number[] = [against!, others!].map(
      (group: IModelLoad[], i: number): number =>
        distance(
          averageModelPoints(
            group.map((load: IModelLoad) => [
              load.centre,
              load.share ?? load.weight,
            ]),
            portions[i]!,
          ),
        ),
    );
    const first: number = (-fixed - rest * b!) / (a! - b!);
    if (!(first > 0 && first < rest))
      throw new Error(
        `its balance does not lie between its two groups, whose centres are ${a} m and ${b} m from the plane`,
      );
    return [first, rest - first];
  }
}
