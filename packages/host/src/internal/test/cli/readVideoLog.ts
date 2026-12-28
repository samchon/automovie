import type { IDeliveryDecode } from "../../delivery/IDeliveryDecode";
import type { IDeliveryVideoLog } from "../../delivery/IDeliveryVideoLog";
import { createDeliveryVideoLog } from "../../delivery/createDeliveryVideoLog";

/** Read the evidence of a written log of a video decode. */
export function readVideoLog(
  log: string,
  expected: Parameters<IDeliveryVideoLog["finish"]>[0],
): Promise<IDeliveryDecode> {
  const reader: IDeliveryVideoLog = createDeliveryVideoLog();
  for (const line of log.split("\n")) reader.push(line);
  return reader.finish(expected);
}
