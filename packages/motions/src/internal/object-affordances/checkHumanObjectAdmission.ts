import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  AutoMovieAffordanceKind,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanObjectChecked,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";
import { createHumanObjectAffordanceFailure } from "./createHumanObjectAffordanceFailure";

/** Check required object kind, sites, travel, and custody at the requested film second. */
export function checkHumanObjectAdmission(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanObject.ICheck,
):
  | IAutoMovieMotionHumanObjectChecked
  | IAutoMovieMotionHumanMeasureFailure {
  const t: number = context.offset + (props.time ?? 0);
  let reader: IAutoMovieMotionHumanPropReader;
  try {
    reader = context.prop(props.prop);
  } catch {
    // The context throws for a subject it lacks; the check reports it as
    // the measure's own failure instead.
    return createHumanObjectAffordanceFailure({
      axis: "prop",
      value: props.prop,
      feasible: null,
      reason: `the performance has no prop "${props.prop}"`,
      fix: "name a prop the performance places",
    });
  }
  const prop: IAutoMovieMotionHumanProp = reader.prop;
  if (props.kind !== undefined) {
    const kind: "ball" | "portable" | "fixture" = readHumanObjectPropKind(prop);
    if (props.kind !== kind && !(props.kind === "portable" && kind === "ball"))
      return createHumanObjectAffordanceFailure({
        axis: "kind",
        value: kind,
        feasible: { kind: "alternatives", values: [props.kind] },
        reason: `"${props.prop}" is a ${kind}, not a ${props.kind}`,
        fix: `give the act a ${props.kind}, or declare "${props.prop}" as one`,
      });
  }
  const affordances: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
  const sites: string[] = [
    ...Object.keys(prop.points),
    ...affordances.map(
      (affordance: IAutoMovieAffordance): string => affordance.id,
    ),
  ];
  for (const [i, site] of (props.sites ?? []).entries())
    if (!sites.includes(site))
      return createHumanObjectAffordanceFailure({
        axis: `sites[${i}]`,
        value: site,
        feasible: { kind: "alternatives", values: sites },
        reason: `"${props.prop}" declares no site "${site}"`,
        fix: "name one of the prop's sites, or declare the site on it",
      });
  const travels: Readonly<Record<string, number>> =
    reader.state?.(t) ?? {};
  for (const [i, joint] of (props.joints ?? []).entries()) {
    const articulation: IAutoMovieAffordance | undefined = affordances.find(
      (affordance: IAutoMovieAffordance): boolean =>
        affordance.id === joint.articulation &&
        HUMAN_OBJECT_TRAVEL_TOLERANCES[affordance.kind] !== undefined,
    );
    if (articulation === undefined)
      return createHumanObjectAffordanceFailure({
        axis: `joints[${i}].articulation`,
        value: joint.articulation,
        feasible: {
          kind: "alternatives",
          values: affordances
            .filter(
              (affordance: IAutoMovieAffordance): boolean =>
                HUMAN_OBJECT_TRAVEL_TOLERANCES[affordance.kind] !== undefined,
            )
            .map((affordance: IAutoMovieAffordance): string => affordance.id),
        },
        reason: `"${props.prop}" has no articulation "${joint.articulation}"`,
        fix: "name one of the prop's articulations",
      });
    const tolerance: IHumanObjectTravelTolerance = HUMAN_OBJECT_TRAVEL_TOLERANCES[articulation.kind]!;
    const travel: number = travels[joint.articulation] ?? 0;
    if (Math.abs(travel - joint.travel) > tolerance.within)
      return createHumanObjectAffordanceFailure({
        axis: `joints[${i}].travel`,
        value: travel,
        feasible: {
          kind: "range",
          minimum: joint.travel - tolerance.within,
          maximum: joint.travel + tolerance.within,
          unit: tolerance.unit,
        },
        reason: `"${props.prop}"'s ${joint.articulation} stands at ${travel} ${tolerance.unit}, beyond ${tolerance.within} ${tolerance.unit} of ${joint.travel} ${tolerance.unit}`,
        fix: "move the articulation to the travel first, or check the travel it stands at",
      });
  }
  if (props.held !== undefined) {
    const holder: IAutoMovieMotionHumanPropReader.IHolder | undefined =
      reader.holderAt?.(t);
    const held: AutoMovieHumanSide | "none" | undefined =
      holder === undefined
        ? "none"
        : holder.subject === context.subject
          ? holder.side
          : undefined;
    if (held !== props.held)
      return createHumanObjectAffordanceFailure({
        axis: "held",
        value: held ?? holder!.subject,
        feasible:
          held === undefined
            ? null
            : { kind: "alternatives", values: [held] },
        reason:
          held === undefined
            ? `"${props.prop}" is held by ${holder!.subject}`
            : held === "none"
              ? `no hand holds "${props.prop}"`
              : `the ${held} hand holds "${props.prop}"`,
        fix: "take the prop in the hand the act needs first, or check the hand that holds it",
      });
  }
  return { success: true };
}

/**
 * What a prop is to a hand: a fixture when declared fixed, a ball when it is
 * one sphere, and portable otherwise.
 */
function readHumanObjectPropKind(
  prop: IAutoMovieMotionHumanProp,
): "ball" | "portable" | "fixture" {
  if (prop.fixed === true) return "fixture";
  return prop.shapes?.length === 1 && prop.shapes[0]!.kind === "sphere"
    ? "ball"
    : "portable";
}

/**
 * How far an articulation's travel may stand from the one checked, in its own
 * unit (`IAutoMovieAffordance.travel`): the film's site attitude for a turn,
 * its site distance for a run.
 */
interface IHumanObjectTravelTolerance {
  /** The tolerance. */
  within: number;

  /** Its unit. */
  unit: "deg" | "m";
}

/**
 * The tolerance of each articulation kind; none for a kind that does not
 * articulate.
 */
const HUMAN_OBJECT_TRAVEL_TOLERANCES: Readonly<Partial<Record<AutoMovieAffordanceKind, IHumanObjectTravelTolerance>>> = {
  hinge: { within: AutoMovieEngineFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  knob: { within: AutoMovieEngineFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  wheel: { within: AutoMovieEngineFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  crank: { within: AutoMovieEngineFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  slider: { within: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
  button: { within: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
  pedal: { within: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
  trigger: { within: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
};
