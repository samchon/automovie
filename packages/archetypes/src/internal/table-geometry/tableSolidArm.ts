import type { ITableDraw } from "./ITableDraw";
import type { TABLE_SOLIDS } from "./TABLE_SOLIDS";

/** Select the same structural arm for emission and assembly inspection. */
export function tableSolidArm(
  kind: ITableDraw["kind"],
): keyof typeof TABLE_SOLIDS {
  switch (kind) {
    case "bar":
    case "altar":
    case "pupilDesk":
      return kind;
    case "counter":
    case "serviceCounter":
      return "counter";
    case "coffee":
    case "desk":
    case "dining":
    case "workbench":
      return "dining";
  }
}
