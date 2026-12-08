import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { admitHumanBases } from "../action-admission/admitHumanBases";
import { admitHumanClaims } from "../action-admission/admitHumanClaims";
import { admitHumanFlights } from "../action-admission/admitHumanFlights";
import { admitHumanForces } from "../action-admission/admitHumanForces";
import { admitHumanLimits } from "../action-admission/admitHumanLimits";
import { admitHumanModifiers } from "../action-admission/admitHumanModifiers";
import { admitHumanTools } from "../action-admission/admitHumanTools";
import { admitHumanWeaponModifiers } from "../action-admission/admitHumanWeaponModifiers";
import { admitHumanWeapons } from "../action-admission/admitHumanWeapons";
import { partName } from "../action-preparation/partName";
import { prepareAdmitHumanInputs } from "./prepareAdmitHumanInputs";

/** Check composition-wide conflicts before each part's input, weapon and force checks. */
export function admitHumanParts(
  context: Pick<IAutoMovieMotionHumanActionContext, "subject"> &
    Partial<Pick<IAutoMovieMotionHumanActionContext, "body">>,
  props: Pick<IAutoMovieMotionHumanAuthoring.IPrepare, "base" | "parts"> & {
    phases: { end: number };
  },
): void {
  const parts: readonly IAutoMovieMotionHumanPreparedPart[] = [
    props.base,
    ...props.parts,
  ];
  const modifiers: readonly string[] = admitHumanModifiers(parts);
  // Body regions share one vocabulary across performers (the acting body's);
  // a context without a body knows none, and keeps every site exclusive.
  admitHumanClaims(
    parts,
    (site: string): boolean =>
      context.body !== undefined &&
      Object.hasOwn(context.body.surfaces.regions, site),
  );
  admitHumanWeaponModifiers(parts, modifiers);
  admitHumanBases(props.parts);
  admitHumanTools(parts);
  admitHumanFlights(props.base, props.parts);
  admitHumanLimits(parts);
  const admitInputs: ReturnType<typeof prepareAdmitHumanInputs> =
    prepareAdmitHumanInputs();
  const earlier: IAutoMovieMotionHumanPreparedPart[] = [];
  parts.forEach((part: IAutoMovieMotionHumanPreparedPart, i: number): void => {
    const name: string = partName(i);
    admitInputs(name, part);
    admitHumanWeapons(name, part, earlier);
    admitHumanForces(name, part, context.subject, props.phases.end);
    earlier.push(part);
  });
}
