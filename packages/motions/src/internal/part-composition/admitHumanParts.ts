import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanPartRefusal } from "../action-admission/IHumanPartRefusal";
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
  context: Context,
  props: Pick<IAutoMovieMotionHumanAuthoring.IPrepare, "base" | "parts"> & {
    phases: { end: number };
  },
): IAutoMovieResult<Parts, IAutoMovieMotionError, Parts | null> {
  const parts: Parts = [props.base, ...props.parts];
  const failures: readonly IHumanPartRefusal[] = check(
    context,
    parts,
    props.phases.end,
  );
  if (failures.length === 0) return { success: true, value: parts };
  const errors: IAutoMovieMotionError[] = failures.map(
    ({ finding }) => finding,
  );
  // A kept part can depend on a later modifier. Admit the shorter sequence
  // against its own composition before exposing it as playable.
  let count: number = Math.min(...failures.map(({ part }) => part));
  while (count > 0) {
    const kept: Parts = [props.base, ...props.parts.slice(0, count - 1)];
    const conflicts: IHumanPartRefusal[] = check(
      context,
      kept,
      props.phases.end,
    );
    if (conflicts.length === 0) return { success: false, value: kept, errors };
    errors.push(...conflicts.map(({ finding }) => finding));
    count = Math.min(...conflicts.map(({ part }) => part));
  }
  return { success: false, value: null, errors };
}
type Parts = readonly [IAutoMovieMotionHumanPreparedPart, ...IAutoMovieMotionHumanPreparedPart[]];

type Context = Pick<IAutoMovieMotionHumanActionContext, "subject"> &
  Partial<Pick<IAutoMovieMotionHumanActionContext, "body">>;

function check(
  context: Context,
  parts: Parts,
  end: number,
): IHumanPartRefusal[] {
  // Select the checks whose inputs can conflict. Keep original part indices
  // and order, including repeated declarations inside a single part.
  let modifiersCount: number = 0;
  let claims: number = 0;
  let weapons: number = 0;
  let tools: number = 0;
  let bases: number = 0;
  let flights: number = 0;
  let limits: number = 0;
  let inputs: number = 0;
  let forces: number = 0;
  for (const [i, part] of parts.entries()) {
    modifiersCount += part.modifiers?.length ?? 0;
    claims += part.claims.length;
    weapons += part.weapons.length;
    tools += Number(part.wields !== undefined);
    if (i !== 0) {
      bases += Number(part.ends !== undefined);
      flights += part.flights;
    }
    limits += part.limits.length;
    inputs += part.inputs.length;
    forces += part.forces.length;
  }
  const modifiers: ReturnType<typeof admitHumanModifiers> =
    modifiersCount > 1 || weapons !== 0 ? admitHumanModifiers(parts) : [];
  // Body regions share one vocabulary across performers (the acting body's);
  // a context without a body knows none, and keeps every site exclusive.
  const conflicts: IHumanPartRefusal[] = [
    ...(Array.isArray(modifiers) ? [] : [modifiers]),
    claims < 2 ? undefined : admitHumanClaims(
      parts,
      (site: string): boolean =>
        context.body !== undefined &&
        Object.hasOwn(context.body.surfaces.regions, site),
    ),
    weapons !== 0 && Array.isArray(modifiers) ? admitHumanWeaponModifiers(parts, modifiers) : undefined,
    bases < 2 ? undefined : admitHumanBases(parts.slice(1), end),
    tools < 2 ? undefined : admitHumanTools(parts),
    flights === 0 ? undefined : admitHumanFlights(parts[0], parts.slice(1)),
    limits < 2 ? undefined : admitHumanLimits(parts),
  ].filter((conflict): conflict is IHumanPartRefusal => conflict !== undefined);
  if (inputs < 2 && weapons < 2 && forces === 0) return conflicts;
  const admitInputs: ReturnType<typeof prepareAdmitHumanInputs> | undefined =
    inputs < 2 ? undefined : prepareAdmitHumanInputs();
  const earlier: IAutoMovieMotionHumanPreparedPart[] = [];
  for (const [i, part] of parts.entries()) {
    const name: string = partName(i);
    for (const finding of [
      part.inputs.length === 0 ? undefined : admitInputs?.(name, part),
      part.weapons.length === 0 ? undefined : admitHumanWeapons(name, part, earlier),
      part.forces.length === 0 ? undefined : admitHumanForces(name, part, context.subject, end),
    ])
      if (finding !== undefined) conflicts.push({ part: i, finding });
    earlier.push(part);
  }
  return conflicts;
}
