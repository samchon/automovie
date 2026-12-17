import { CAR_RECIPE_WINDOW } from "./CAR_RECIPE_WINDOW";
import { CAR_WHEEL_SOURCE } from "./CAR_WHEEL_SOURCE";
import type { CarPlanBinding } from "./CarPlanBinding";
import type { ICarPlanOutputs } from "./ICarPlanOutputs";
import type { ICarSnapshot } from "./ICarSnapshot";
import { carPlanFor } from "./carPlanFor";
import { demandCarSteeringRows } from "./demandCarSteeringRows";
import { demandCarWheelCentre } from "./demandCarWheelCentre";
import { layoutCarShell } from "./layoutCarShell";

/**
 * Extend a private candidate. A full contact projection and a whole
 * model both resolve steering followers, including their travel checks.
 * A mass read needs all four centres and no contacts. A previously filled
 * result can be borrowed if its caller will not extend that binding.
 */
export function prepareCarPlan(
  snapshot: ICarSnapshot,
  demand: "contact" | "mass" | "projection" | "model",
  borrow?: keyof ICarPlanOutputs,
): CarPlanBinding {
  const { d, side, kind } = snapshot.car;
  const previous: CarPlanBinding | undefined = snapshot.plan;
  if (borrow !== undefined && previous !== undefined && snapshot.bound?.d === d &&
    previous.inputs.side === side && previous.inputs.kind === kind && previous.slots.has(borrow))
    return previous;
  if (demand !== "contact")
    for (const { station } of CAR_WHEEL_SOURCE) {
      const centre: ReturnType<typeof demandCarWheelCentre> = demandCarWheelCentre(
        d,
        snapshot,
        station,
      );
      if (demand !== "mass" && station.steer !== null)
        demandCarSteeringRows(d, snapshot, station.name, centre.x);
    }
  snapshot.shell ??= layoutCarShell(kind, d);
  const { centres, rows } = snapshot;
  if (previous !== undefined && snapshot.bound?.d === d &&
    previous.inputs.side === side && snapshot.bound.centres === centres && snapshot.bound.rows === rows)
    snapshot.plan = previous.fork();
  else {
    snapshot.plan = carPlanFor(kind).bind({
      ...d, ...snapshot.shell, d, side, centres, rows, kind,
      top: d.height!, window: snapshot.shell.belt + CAR_RECIPE_WINDOW,
    }, previous);
    // A selective wheel read may predate the first binding. Retain its
    // source object when the complete model demands the remaining wheels.
    snapshot.bound = { d, centres, rows };
  }
  return snapshot.plan;
}
