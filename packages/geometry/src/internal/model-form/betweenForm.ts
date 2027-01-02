import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { facing } from "../rigid-transforms/transform/facing";
import { of } from "../rigid-transforms/transform/of";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import { midpoint } from "../scalar-arithmetic/scalarArithmetic/midpoint";
import type { IModelForm } from "./IModelForm";
import { primitiveForm } from "./primitiveForm";

export function betweenForm(
  a: IAutoMovieVector3, b: IAutoMovieVector3,
  profile: number | { width: number; depth: number },
  round?: boolean,
  across?: IAutoMovieVector3,
  moments: boolean = true,
): IModelForm {
  const dx: number = b.x - a.x;
  const dy: number = b.y - a.y;
  const dz: number = b.z - a.z;
  const ax: number = dx < 0 ? -dx : dx;
  const ay: number = dy < 0 ? -dy : dy;
  const az: number = dz < 0 ? -dz : dz;
  const max: number = ax > ay ? (ax > az ? ax : az) : ay > az ? ay : az;
  const height: number =
    max === 0
      ? 0
      : max > 1e-150 && max < 1e150
        ? Math.sqrt(dx * dx + dy * dy + dz * dz)
        : hypotBinary64(dx, dy, dz);
  if (height <= 0) throw new RangeError("A bar needs distinct endpoints");
  // The difference or the length of two far endpoints can overflow.
  if (height === Infinity) throw new RangeError("Unrepresentable bar length");
  const direction: IAutoMovieVector3 = { x: dx, y: dy, z: dz };
  const center: IAutoMovieVector3 = {
    x: midpoint(a.x, b.x),
    y: midpoint(a.y, b.y),
    z: midpoint(a.z, b.z),
  };
  // Keep a rim vertex at the crown of a horizontal cylinder. Its faceted
  // collider must carry a contact at the declared radius above the shaft.
  const width: IAutoMovieVector3 | undefined = across ??
    (typeof profile === "number" && !round && dy === 0 ? { x: 0, y: 1, z: 0 } : undefined);
  const frame = width
    ? facing(center, direction, width)
    : of(center, shortestArcBetween({ x: 0, y: 1, z: 0 }, direction));
  return primitiveForm(
    typeof profile === "number"
      ? { type: round ? "capsule" : "cylinder", radius: profile, height }
      : { type: "box", ...profile, height },
    frame,
    moments,
  );
}
