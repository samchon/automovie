import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IGroupHold } from "./IGroupHold";
import type { ILevelGroup } from "./ILevelGroup";
import type { IMovedMass } from "./IMovedMass";
import { leadMassWishes } from "./leadMassWishes";
import { moveCommonMass } from "./moveCommonMass";
import { moveHeldMasses } from "./moveHeldMasses";
import { readMassGroup } from "./readMassGroup";
import { settleMassHolds } from "./settleMassHolds";
import { tellMass } from "./tellMass";
import { tellUnknownAxles } from "./tellUnknownAxles";

/**
 * Move groups of bodies.
 *
 * Groups that hold each other are moved together. Without a hold each moves by itself, and
 * where the place of its load on one level plane tells everything, that smaller form is
 * asked first. What it cannot decide, such as a path that would leave the friction, goes on
 * to the form with whole forces and moments. That one always gives a movement, the nearest
 * where none stays within its bounds.
 */
export function moveCommonMasses(
  { gravity, groups: asked, holds: stated, tolerance }: AutoMovieKinematicsMassMovement.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IAnswer, AutoMovieKinematicsMassMovement.IAnswer> {
  const findings: StagedFinding[] = [];
  const moves: readonly boolean[] = asked.map(({ phases }, group) => {
    const light = phases.find(({ mass }) => !(mass > 0));
    if (!light && phases.some(({ interval }) => interval.end > interval.start))
      return true;
    findings.push(
      light
        ? tellMass(
            "range",
            light.mass,
            "A mass above 0 kilograms",
            `The bodies of phase ${light.phase} have no mass, so no weight tells how group ${group} moves. It has no movement.`,
            "State the masses of the links of the rig.",
          )
        : tellMass(
            "reference",
            group,
            "A phase with a length",
            `Group ${group} has no phase with a length, so there is no time in which it could move. It has no movement.`,
            "Give the group the phases of the stretch.",
          ),
    );
    return false;
  });
  const holds: readonly AutoMovieKinematicsMassMovement.IHold[] = settleMassHolds(
    asked,
    stated,
    moves,
    findings,
  );
  const moving: readonly number[] = asked.flatMap((_, index) => (moves[index]
    ? [index]
    : []));
  const read: readonly ILevelGroup[] = moving.map((index) =>
    readMassGroup(
      asked[index]!,
      gravity,
      tolerance,
      holds.flatMap((hold, number): readonly IGroupHold[] =>
        hold.a === index || hold.b === index
          ? [{ number, side: hold.a === index ? 1 : -1, hold }]
          : [],
      ),
      findings,
    ),
  );

  const bodies: readonly Int32Array[] = moving.map(
    (index) => asked[index]!.bodies,
  );
  const moved: readonly IMovedMass[] = holds.length
    ? leadMassWishes(read, tolerance, (groups) =>
        moveHeldMasses(groups, bodies, tolerance),
      )
    : read.flatMap((level, index) =>
        leadMassWishes([level], tolerance, ([group]) => {
          const pressed: IMovedMass | null = group!.pressed
            ? moveCommonMass(group!, bodies[index]!, tolerance)
            : null;
          return pressed
            ? [pressed]
            : moveHeldMasses([group!], [bodies[index]!], tolerance);
        }),
      );
  const fall: number = AutoMovieGeometryVector3.length(gravity);
  for (const [index, one] of moved.entries())
    findings.push(...one.findings, ...tellUnknownAxles(asked[moving[index]!]!, one.movement, fall));
  return answerWith(
    {
      groups: asked.map((group, index): Movement => {
        const own: number = moving.indexOf(index);
        return own < 0 ? stay(group) : complete(group, moved[own]!.movement);
      }),
    },
    findings,
  );
}

type Movement = AutoMovieKinematicsMassMovement.IMovement;

/** The answer of a group that has no movement. */
function stay(
  { phases, wishes }: AutoMovieKinematicsMassMovement.IGroup,
): Movement {
  return {
    masses: [],
    missed: new Float64Array(wishes.length).fill(Infinity),
    held: wishes.map(() => new Int32Array()),
    reserves: new Float64Array(phases.length).fill(Infinity),
    untested: [],
  };
}

/** Tell a movement by the phases that were asked, those that were left out too. */
function complete(
  { phases }: AutoMovieKinematicsMassMovement.IGroup,
  movement: Movement,
): Movement {
  return {
    ...movement,
    reserves: Float64Array.from(
      phases,
      (_, phase) => movement.reserves[phase] ?? Infinity,
    ),
  };
}
