import {
  AutoMovieEngineGravity,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyPushed,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanMeasure } from "../../body/AutoMovieMotionHumanMeasure";
import { WALK_FROUDE } from "../../internal/gait-admission/WALK_FROUDE";

/** Measure a horizontal handle load on level footing. */
export function measureCustodyPush(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IMeasurePush,
): IMeasuredPush | IAutoMovieMotionHumanMeasureFailure {
  const { handles, resistance }: IAutoMovieMotionHumanCustody.IMeasurePush =
    props;
  if (
    handles.length < 1 ||
    handles.length > 2 ||
    (handles.length === 2 && handles[0]!.side === handles[1]!.side)
  )
    return {
      success: false,
      kind: "parameter",
      axis: "handles",
      value: handles,
      feasible: null,
      reason: "a push needs one handle per hand, with at least one hand",
      fix: "give one handle or one for each hand",
    };
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.carrier);
  const sites: readonly IAutoMovieAffordance[] = reader.prop.affordances ?? [];
  const entry: IAutoMovieRigidTransform = reader.frame(context.offset);
  const place: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
    AutoMovieEngineRigidTransform.preparePoint(entry);
  let totalHeight: number = 0;
  for (const [index, { site }] of handles.entries()) {
    const handle: IAutoMovieAffordance | undefined = sites.find(
      (candidate: IAutoMovieAffordance): boolean => candidate.id === site,
    );
    if (handle === undefined)
      return {
        success: false,
        kind: "affordance",
        axis: `handles[${index}].site`,
        value: site,
        feasible: {
          kind: "alternatives",
          values: sites.map(({ id }: IAutoMovieAffordance): string => id),
        },
        reason: `"${props.carrier}" declares no handle "${site}"`,
        fix: "name a handle the carrier declares",
      };
    totalHeight +=
      reader.prepareSite?.(site)(context.offset).position.y ??
      place(handle.frame.translation).y;
  }
  const gravity: number = AutoMovieEngineGravity.STANDARD;
  let newtons: number;
  if (resistance.type === "force") newtons = resistance.newtons;
  else {
    for (const field of ["load", "coefficient"] as const) {
      if (resistance[field] < 0)
        return {
          success: false,
          kind: "parameter",
          axis: `resistance.${field}`,
          value: resistance[field],
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: null,
            unit: field === "load" ? "kg" : "",
          },
          reason: `the carrier's resistance ${field} is negative`,
          fix: `give a nonnegative ${field}`,
        };
    }
    if (reader.prop.body === undefined)
      return {
        success: false,
        kind: "parameter",
        axis: "resistance",
        value: resistance,
        feasible: null,
        reason: `"${props.carrier}" has no mass for a weight-based resistance`,
        fix: "give the carrier a body mass or state its resistance in newtons",
      };
    newtons =
      resistance.coefficient === 0
        ? 0
        : resistance.coefficient *
          (reader.prop.body.mass + resistance.load) *
          gravity;
  }
  const { body, entry: { feet } }: IAutoMovieMotionHumanActionContext = context;
  const weight: number = body.massModel.mass * gravity;
  // Same nominal shoe-floor coefficient as workoutWallSit. Coulomb friction
  // gives the horizontal force bound for a purely horizontal handle reaction.
  const maximum: number = 0.6 * weight;
  if (newtons < 0 || newtons > maximum)
    return {
      success: false,
      kind: "parameter",
      axis: "resistance",
      value: newtons,
      feasible: { kind: "range", minimum: 0, maximum, unit: "N" },
      reason: `the requested ${newtons} N falls outside the nominal traction range`,
      fix: "give a resistance from zero to the stated traction limit",
    };

  const floor: number = AutoMovieMotionHumanMeasure.prepareFloor(body)(feet);
  // Equal handle force shares give F times their mean height as the moment.
  // The body's weight balances it at a horizontal offset F*h / W. Use hip
  // height as the effective rise of the body line for the trunk-angle proxy.
  const height: number = Math.max(0, totalHeight / handles.length - floor);
  const tilt: number =
    (Math.atan2(newtons * height, weight * body.measure.hipHeight) * 180) /
    Math.PI;
  // P = F*v. Garcin et al. (1996, doi:10.1007/BF00242278) tested sedentary
  // subjects pushing at 7 kg-force and 3 km/h. Use that external power as a
  // provisional staging budget, capped by the shared unloaded slow gait.
  const power: number = 7 * gravity * (3 / 3.6);
  const slow: number = Math.sqrt(
    WALK_FROUDE.slow * gravity * body.measure.hipHeight,
  );
  return {
    success: true,
    reader,
    entry,
    effort: {
      success: true,
      newtons,
      lean: props.direction === "push" ? tilt : -tilt,
      speed: newtons === 0 ? slow : Math.min(slow, power / newtons),
    },
  };
}

/** Successful effort and the entry placement shared by the push planner. */
interface IMeasuredPush {
  success: true;
  effort: IAutoMovieMotionHumanCustodyPushed;
  reader: IAutoMovieMotionHumanPropReader;
  entry: IAutoMovieRigidTransform;
}
