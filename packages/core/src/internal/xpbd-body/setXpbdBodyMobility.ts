import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import type { IXpbdBodyMobility } from "./IXpbdBodyMobility";

/** Set a body's mobility and notify its world when that membership changes. */
export function setXpbdBodyMobility(
  mobility: IXpbdBodyMobility,
  body: AutoMovieCoreXpbdBody,
  dynamic: boolean,
): void {
  if (mobility.dynamic === dynamic) return;
  mobility.dynamic = dynamic;
  mobility.changed?.call(body);
}
