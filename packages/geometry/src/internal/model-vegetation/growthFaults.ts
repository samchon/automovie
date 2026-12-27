import type { IAutoMovieModelShapePattern } from "@automovie/interface";

import { length } from "../vectors/vector3/length";
import type { IGrowthRule } from "./IGrowthRule";

/**
 * What of a growth names no limb or no size, each with the place below the rule that
 * says it.
 *
 * Read it before anything is counted or grown.
 */
export function growthFaults(rule: IGrowthRule): growthFaults.IFault[] {
  const faults: growthFaults.IFault[] = [];
  const { seed, limbs, first, radius, rounds, least, most, age, pull, fit } = rule;
  const hold = (
    kept: boolean,
    path: string,
    value: unknown,
    reason: string,
  ): void => {
    if (!kept) faults.push({ path, value, reason });
  };
  const bearing = (
    path: string,
    item: IAutoMovieModelShapePattern.IBearing,
  ): void => {
    const { count = 1, start = 0, end = 1, size = 1, shorter = 0, chance = 1, vary } = item;
    hold(
      Object.hasOwn(limbs, item.limb),
      `${path}.limb`,
      item.limb,
      `No limb of the growth is named "${item.limb}".`,
    );
    hold(
      isCount(count, 0),
      `${path}.count`,
      count,
      "Limbs are counted by a whole number of 0 or more.",
    );
    hold(
      start >= 0 && start <= 1,
      `${path}.start`,
      start,
      "A limb stands at a share from 0 to 1 of what bears it.",
    );
    hold(
      end >= start && end <= 1,
      `${path}.end`,
      end,
      "The last limb stands no nearer the base than the first and no farther than the end.",
    );
    hold(
      (item.radius ?? 1) > 0,
      `${path}.radius`,
      item.radius,
      "A borne limb needs a radius.",
    );
    hold(size > 0, `${path}.size`, size, "A borne limb needs a size.");
    hold(
      isShare(shorter),
      `${path}.shorter`,
      shorter,
      "A limb lacks a share from 0 to 1 of its size.",
    );
    hold(
      isShare(chance),
      `${path}.chance`,
      chance,
      "A share from 0 to 1 of the limbs grows.",
    );
    hold(
      (vary?.size ?? 0) >= 0 && (vary?.size ?? 0) < 1,
      `${path}.vary.size`,
      vary?.size,
      "A size varies by a share from 0 to less than 1.",
    );
    hold(
      (vary?.angle ?? 0) >= 0,
      `${path}.vary.angle`,
      vary?.angle,
      "An angle varies by 0 degrees or more.",
    );
    hold(
      (vary?.turn ?? 0) >= 0,
      `${path}.vary.turn`,
      vary?.turn,
      "A turn varies by 0 degrees or more.",
    );
  };

  const bearings = (
    path: string,
    items: readonly IAutoMovieModelShapePattern.IBearing[],
  ): void => {
    const names: Set<string> = new Set();
    items.forEach((item, index): void => {
      const name: string = item.id ?? String(index);
      hold(
        !names.has(name),
        `${path}[${index}].id`,
        name,
        `Two of these are named "${name}".`,
      );
      names.add(name);
      bearing(`${path}[${index}]`, item);
    });
  };

  hold(
    isCount(seed, 0),
    ".seed",
    seed,
    "A growth's seed is an unsigned 32-bit integer.",
  );
  if (typeof first === "string")
    hold(Object.hasOwn(limbs, first), ".first", first, `No limb of the growth is named "${first}".`);
  else {
    hold(
      first.length > 0,
      ".first",
      first.length,
      "At least one limb grows from the origin.",
    );
    bearings(".first", first);
  }
  hold(radius > 0, ".radius", radius, "A growth needs a radius at its origin.");
  hold(
    isCount(rounds, 1),
    ".rounds",
    rounds,
    "The limbs from the origin to a tip are counted by a whole number of 1 or more.",
  );
  hold(
    least === undefined || least > 0,
    ".least",
    least,
    "The shortest limb has a length.",
  );
  hold(
    most === undefined || isCount(most, 1),
    ".most",
    most,
    "The sections of all limbs are counted by a whole number of 1 or more.",
  );
  for (const [name, limb] of Object.entries(limbs)) {
    const path: string = `.limbs[${JSON.stringify(name)}]`;
    hold(
      limb.length > 0,
      `${path}.length`,
      limb.length,
      "A limb needs a length.",
    );
    hold(
      isShare(limb.taper),
      `${path}.taper`,
      limb.taper,
      "A limb loses a share from 0 to 1 of its radius.",
    );
    hold(
      isCount(limb.sections, 1),
      `${path}.sections`,
      limb.sections,
      "A limb has a whole number of 1 section or more.",
    );
    hold(
      limb.sides === undefined || isCount(limb.sides, 3),
      `${path}.sides`,
      limb.sides,
      "A round limb has a whole number of 3 sides or more.",
    );
    bearings(`${path}.bears`, limb.bears ?? []);
  }
  if (age !== undefined) {
    hold(
      isShare(age.stage),
      ".age.stage",
      age.stage,
      "A growth's stage is a share from 0 to 1.",
    );
    hold(
      age.onset >= 0 && age.onset * (rounds - 1) < 1,
      ".age.onset",
      age.onset,
      `The onset times the ${rounds - 1} limbs that bear the last one stays from 0 to less than 1, or the last would never begin.`,
    );
  }
  if (pull !== undefined) {
    // The norm of huge components can overflow.
    const reach: number = length(pull.direction);
    hold(
      reach > 0 && reach < Infinity,
      ".pull.direction",
      pull.direction,
      "What pulls the limbs needs a direction.",
    );
  }
  if (fit !== undefined) {
    hold(
      fit.height > 0,
      ".fit.height",
      fit.height,
      "A growth is brought to a height.",
    );
    hold(
      fit.radius > 0,
      ".fit.radius",
      fit.radius,
      "A growth is brought to a radius.",
    );
    hold(
      fit.width === undefined || fit.width > 0,
      ".fit.width",
      fit.width,
      "A growth is brought to a width.",
    );
  }
  return faults;
}
export namespace growthFaults {
  /** One field that cannot be followed. */
  export interface IFault {
    /** The field, from the rule on. */
    readonly path: string;
    readonly value: unknown;
    readonly reason: string;
  }
}

/** Whether a value is a whole number of the unsigned 32-bit range, no less than this. */
function isCount(value: number, least: number): boolean {
  return Number.isInteger(value) && value >= least && value <= 0xffffffff;
}

function isShare(value: number): boolean {
  return value >= 0 && value <= 1;
}
