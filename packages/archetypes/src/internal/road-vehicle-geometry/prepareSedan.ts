import { CAR_RECIPE_WINDOW } from "./CAR_RECIPE_WINDOW";
import { CAR_WHEEL_SOURCE } from "./CAR_WHEEL_SOURCE";
import type { ICarSnapshot } from "./ICarSnapshot";
import { SEDAN_PLAN } from "./SEDAN_PLAN";
import type { SedanBinding } from "./SedanBinding";
import { demandCarSteeringRows } from "./demandCarSteeringRows";
import { demandCarWheelCentre } from "./demandCarWheelCentre";
import { layoutCarShell } from "./layoutCarShell";

/**
 * Extend a private candidate. Only a whole model needs the steering laws.
 * A mass read needs all four centres and no contacts.
 */
export function prepareSedan(
  snapshot: ICarSnapshot,
  demand: "contact" | "mass" | "model",
): SedanBinding {
  const { d, side } = snapshot.car;
  const previous: SedanBinding | undefined = snapshot.sedan;
  if (demand !== "contact")
    for (const { station } of CAR_WHEEL_SOURCE) {
      const centre: ReturnType<typeof demandCarWheelCentre> = demandCarWheelCentre(d, snapshot, station);
      if (demand === "model" && station.steer !== null)
        demandCarSteeringRows(d, snapshot, station.name, centre.x);
    }
  snapshot.shell ??= layoutCarShell("sedan", d);
  const { centres, rows } = snapshot;
  snapshot.sedan = previous !== undefined && previous.inputs.d === d &&
    previous.inputs.side === side && previous.inputs.centres === centres && previous.inputs.rows === rows
    ? previous.fork()
    : SEDAN_PLAN.bind({
        ...d, ...snapshot.shell, d, side, centres, rows, kind: "sedan",
        top: d.height!, window: snapshot.shell.belt + CAR_RECIPE_WINDOW,
      }, previous);
  return snapshot.sedan;
}
