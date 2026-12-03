import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { admitHumanBases } from "./admitHumanBases";
import { admitHumanClaims } from "./admitHumanClaims";
import { admitHumanFlights } from "./admitHumanFlights";
import { admitHumanForces } from "./admitHumanForces";
import { admitHumanInputs } from "./admitHumanInputs";
import { admitHumanLimits } from "./admitHumanLimits";
import { admitHumanModifiers } from "./admitHumanModifiers";
import { admitHumanWeaponModifiers } from "./admitHumanWeaponModifiers";
import { admitHumanTools } from "./admitHumanTools";
import { admitHumanWeapons } from "./admitHumanWeapons";

/*
 * Refuse parts that contradict one another or leave the motion
 * (`AutoMovieMotionHumanAuthoring.prepare`): an input's name read as two
 * frames, a weapon's name repeated, a slot claimed by two parts at once, a
 * force outside the motion or on the performer, limits that leave a joint no
 * range, two tools wielded, two flights planned and two bases to end on.
 */
export function admitHumanParts(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanAuthoring.IPrepare,
): void {
  const parts: readonly IAutoMovieMotionHumanPreparedPart[] = [
    props.base,
    ...props.parts,
  ];
  const modifiers: readonly string[] = admitHumanModifiers(parts);
  admitHumanClaims(parts);
  admitHumanWeaponModifiers(parts, modifiers);
  admitHumanBases(props.parts);
  admitHumanTools(parts);
  admitHumanFlights(props.base, props.parts);
  admitHumanLimits(parts);
  parts.forEach((part: IAutoMovieMotionHumanPreparedPart, i: number): void => {
    const name: string = i === 0 ? "base" : `parts[${i - 1}]`;
    const earlier: readonly IAutoMovieMotionHumanPreparedPart[] = parts.slice(
      0,
      i,
    );
    admitHumanInputs(name, part, earlier);
    admitHumanWeapons(name, part, earlier);
    admitHumanForces(name, part, context.subject, props.phases.end);
  });
}
