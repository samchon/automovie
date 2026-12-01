import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionSlot,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Refuse parts that contradict one another or leave the motion
 * (`AutoMovieMotionHumanAuthoring.prepare`): an input's name read as two
 * frames, a weapon's name repeated, a slot claimed by two parts at once, a
 * force outside the motion or on the performer, and two bases to end on.
 */
export function admitHumanParts(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanAuthoring.IPrepare,
): void {
  admitBases(props.parts);
  [props.base, ...props.parts].forEach(
    (
      part: IAutoMovieMotionHumanPreparedPart,
      i: number,
      all: readonly IAutoMovieMotionHumanPreparedPart[],
    ): void => {
      const name: string = i === 0 ? "base" : `parts[${i - 1}]`;
      const earlier: readonly IAutoMovieMotionHumanPreparedPart[] = all.slice(
        0,
        i,
      );
      admitInputs(name, part, earlier);
      admitWeapons(name, part, earlier);
      admitClaims(name, part, earlier);
      admitForces(name, part, context.subject, props.phases.duration);
    },
  );
}

/*
 * Refuse a part that names an earlier part's input for another frame.
 */
function admitInputs(
  name: string,
  part: IAutoMovieMotionHumanPreparedPart,
  earlier: readonly IAutoMovieMotionHumanPreparedPart[],
): void {
  part.inputs.forEach(
    (input: IAutoMovieMotionHumanPreparedInput, j: number): void => {
      const other: IAutoMovieMotionHumanPreparedInput | undefined = earlier
        .flatMap(
          (
            before: IAutoMovieMotionHumanPreparedPart,
          ): readonly IAutoMovieMotionHumanPreparedInput[] => before.inputs,
        )
        .find(
          (before: IAutoMovieMotionHumanPreparedInput): boolean =>
            before.name === input.name &&
            JSON.stringify(before) !== JSON.stringify(input),
        );
      if (other !== undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${name}.inputs[${j}].name`,
          value: input.name,
          reason: `an earlier input of the motion named "${input.name}" reads another frame`,
          fix: "name the second input apart",
        });
    },
  );
}

/*
 * Refuse a weapon named as an earlier one of the motion.
 */
function admitWeapons(
  name: string,
  part: IAutoMovieMotionHumanPreparedPart,
  earlier: readonly IAutoMovieMotionHumanPreparedPart[],
): void {
  const ids: readonly string[] = [...earlier, part].flatMap(
    (before: IAutoMovieMotionHumanPreparedPart): string[] =>
      before.weapons.map(
        (weapon: IAutoMovieMotionHumanPreparedWeapon): string => weapon.id,
      ),
  );
  const first: number = ids.length - part.weapons.length;
  part.weapons.forEach(
    (weapon: IAutoMovieMotionHumanPreparedWeapon, j: number): void => {
      if (ids.indexOf(weapon.id) < first + j)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${name}.weapons[${j}].id`,
          value: weapon.id,
          reason: `an earlier weapon of the motion is named "${weapon.id}" too`,
          fix: "give each weapon of the motion its own name",
        });
    },
  );
}

/*
 * Refuse a claim on a slot an earlier part holds at the same time.
 */
function admitClaims(
  name: string,
  part: IAutoMovieMotionHumanPreparedPart,
  earlier: readonly IAutoMovieMotionHumanPreparedPart[],
): void {
  part.claims.forEach((claim: IAutoMovieMotionSlot.IClaim, j: number): void => {
    const clash: IAutoMovieMotionSlot.IClaim | undefined = earlier
      .flatMap(
        (
          before: IAutoMovieMotionHumanPreparedPart,
        ): readonly IAutoMovieMotionSlot.IClaim[] => before.claims,
      )
      .find(
        (other: IAutoMovieMotionSlot.IClaim): boolean =>
          other.entity === claim.entity &&
          other.site === claim.site &&
          Math.max(other.from, claim.from) < Math.min(other.to, claim.to),
      );
    if (clash !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: `${name}.claims[${j}]`,
        value: `${claim.entity}.${claim.site}`,
        reason: `two parts of the motion claim ${claim.entity}'s ${claim.site} from ${Math.max(clash.from, claim.from)} s to ${Math.min(clash.to, claim.to)} s`,
        fix: "claim the slot in one part, or at times that do not overlap",
      });
  });
}

/*
 * Refuse a force whose window leaves the motion or that acts on the performer.
 */
function admitForces(
  name: string,
  part: IAutoMovieMotionHumanPreparedPart,
  subject: string,
  duration: number,
): void {
  part.forces.forEach(
    (force: IAutoMovieMotionHumanForceSustainedInput, j: number): void => {
      if (!(force.from >= 0 && force.from <= force.to && force.to <= duration))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${name}.forces[${j}]`,
          value: { from: force.from, to: force.to },
          feasible: { kind: "range", minimum: 0, maximum: duration, unit: "s" },
          reason: `the force acts from ${force.from} s to ${force.to} s of a ${duration} s motion`,
          fix: "give the force a window within the motion, its end at or after its start",
        });
      if (force.subject === subject)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${name}.forces[${j}].subject`,
          value: force.subject,
          reason: `the force acts on "${force.subject}", the performer exerting it`,
          fix: "name the partner the force acts on",
        });
    },
  );
}

/*
 * Refuse two parts that end the motion on different bases.
 */
function admitBases(parts: readonly IAutoMovieMotionHumanPreparedPart[]): void {
  const first: IAutoMovieMotionHumanPreparedPart | undefined = parts.find(
    (part: IAutoMovieMotionHumanPreparedPart): boolean =>
      part.ends !== undefined,
  );
  parts.forEach((part: IAutoMovieMotionHumanPreparedPart, i: number): void => {
    if (
      part.ends !== undefined &&
      JSON.stringify(part.ends) !== JSON.stringify(first!.ends)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `parts[${i}].ends`,
        value: part.ends,
        reason: `two parts end the motion on different bases, ${JSON.stringify(first!.ends)} and ${JSON.stringify(part.ends)}`,
        fix: "end the motion on one base, or set the body down in a motion of its own",
      });
  });
}
