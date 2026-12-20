import type { ITrafficRefusal } from "./ITrafficRefusal";

export function refuseTraffic(
  type: ITrafficRefusal["type"],
  axis: string,
  value: number,
  fix: string,
  range?: ITrafficRefusal["range"],
): ITrafficRefusal {
  return { success: false, type, axis, value, fix, range };
}
