import type { AxisReader } from "./AxisReader";
import type { FractionVector } from "./FractionVector";
import type { IAxis } from "./IAxis";
import type { ICenterPath } from "./ICenterPath";

/** Read an axis, or the centre of a sphere as a zero-length axis. */
export function prepareAxis(path: ICenterPath): AxisReader {
  return (
    path.axis ??
    ((t: number): IAxis | undefined => {
      const point: FractionVector | undefined = path.at(t);
      return point === undefined ? undefined : { start: point, end: point };
    })
  );
}
