import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { admitHumanBases } from "../../compose/prepared/admitHumanBases";
import { admitHumanClaims } from "../../compose/prepared/admitHumanClaims";
import { admitHumanFlights } from "../../compose/prepared/admitHumanFlights";
import { admitHumanForces } from "../../compose/prepared/admitHumanForces";
import { admitHumanInputs } from "./admitHumanInputs";
import { admitHumanLimits } from "../../compose/prepared/admitHumanLimits";
import { admitHumanModifiers } from "../../compose/prepared/admitHumanModifiers";
import { admitHumanTools } from "../../compose/prepared/admitHumanTools";
import { admitHumanWeaponModifiers } from "../../compose/prepared/admitHumanWeaponModifiers";
import { admitHumanWeapons } from "../../compose/prepared/admitHumanWeapons";

/** Check composition-wide conflicts before each part's input, weapon and force checks. */
export function admitHumanParts(
  context: Pick<IAutoMovieMotionHumanActionContext, "subject">,
  props: Pick<IAutoMovieMotionHumanAuthoring.IPrepare, "base" | "parts"> & {
    phases: { end: number };
  },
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
