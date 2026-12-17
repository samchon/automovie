import type { IHumanSequentialConvexRow } from "./IHumanSequentialConvexRow";
import type { IMotionGroupMember } from "./IMotionGroupMember";

/**
 * Lay a group's variables out as one vector: every member's values at every
 * free step, as the rows of TrajOpt's `VarArray` hold the joints of each
 * timestep (`TrajOptProb::TrajOptProb`, tesseract-robotics/trajopt 23335de0,
 * `trajopt/src/problem_description.cpp`).
 *
 * A fixed step keeps its start. TrajOpt states it by equalities on its
 * variables (`fixed_timesteps`), and here its values are constants, which have
 * the same solutions.
 *
 * @param members The members.
 * @param start Each step's values of each member.
 * @param fixed The steps that keep their start.
 * @returns The layout.
 */
export function createMotionGroupLayout(
  members: readonly IMotionGroupMember[],
  start: readonly (readonly (readonly number[])[])[],
  fixed: readonly number[],
): IMotionGroupLayout {
  const offsets: number[] = [];
  let width: number = 0;
  for (const { low } of members) {
    offsets.push(width);
    width += low.length;
  }
  const kept: ReadonlySet<number> = new Set(fixed);
  const free: readonly number[] = start
    .map((_: unknown, step: number): number => step)
    .filter((step: number): boolean => !kept.has(step));
  const rows: ReadonlyMap<number, number> = new Map(
    free.map((step: number, row: number): [number, number] => [step, row]),
  );
  const at = (
    step: number,
    member: number,
    variable: number,
  ): number | undefined => {
    const row: number | undefined = rows.get(step);
    return row === undefined
      ? undefined
      : row * width + offsets[member]! + variable;
  };
  const read = (
    x: readonly number[],
    step: number,
    member: number,
  ): readonly number[] => {
    const row: number | undefined = rows.get(step);
    if (row === undefined) return start[step]![member]!;
    const first: number = row * width + offsets[member]!;
    return x.slice(first, first + members[member]!.low.length);
  };
  // `CollisionEvaluator` keeps its contacts by the values they were read at;
  // here every term that reads one iterate shares its placements.
  const placed: WeakMap<
    readonly number[],
    Map<number, readonly IMotionGroupMember.IPlacement[]>
  > = new WeakMap();
  return {
    free,
    at,
    read,
    place: (
      x: readonly number[],
      step: number,
    ): readonly IMotionGroupMember.IPlacement[] => {
      const steps: Map<number, readonly IMotionGroupMember.IPlacement[]> =
        placed.get(x) ?? new Map();
      placed.set(x, steps);
      const known: readonly IMotionGroupMember.IPlacement[] | undefined =
        steps.get(step);
      if (known !== undefined) return known;
      const made: IMotionGroupMember.IPlacement[] = members.map(
        (
          member: IMotionGroupMember,
          i: number,
        ): IMotionGroupMember.IPlacement => member.place(read(x, step, i)),
      );
      steps.set(step, made);
      return made;
    },
    slopes: (
      step: number,
      rates: ReadonlyMap<number, readonly number[]>,
    ): Pick<IHumanSequentialConvexRow, "index" | "slope"> => {
      const index: number[] = [];
      const slope: number[] = [];
      for (const [member, values] of rates)
        values.forEach((value: number, variable: number): void => {
          if (value === 0) return;
          index.push(at(step, member, variable)!);
          slope.push(value);
        });
      return { index, slope };
    },
  };
}

/** A group's variables as one vector. */
export interface IMotionGroupLayout {
  /** The steps whose values are variables, ascending. */
  readonly free: readonly number[];

  /** A variable's place in the vector; undefined at a fixed step. */
  at(step: number, member: number, variable: number): number | undefined;

  /** A member's values at a step. */
  read(x: readonly number[], step: number, member: number): readonly number[];

  /** Every member placed at a step. */
  place(
    x: readonly number[],
    step: number,
  ): readonly IMotionGroupMember.IPlacement[];

  /** Rates by member and variable at a free step, as slopes of the vector. */
  slopes(
    step: number,
    rates: ReadonlyMap<number, readonly number[]>,
  ): Pick<IHumanSequentialConvexRow, "index" | "slope">;
}
