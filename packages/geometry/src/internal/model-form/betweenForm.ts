import type { IAutoMovieVector3 } from "@automovie/interface";

import { facing } from "../rigid-transforms/transform/facing";
import { of } from "../rigid-transforms/transform/of";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import { subtract } from "../vectors/vector3/subtract";
import type { IModelForm } from "./IModelForm";
import { primitiveForm } from "./primitiveForm";

export function betweenForm(
  a: IAutoMovieVector3, b: IAutoMovieVector3,
  profile: number | { width: number; depth: number },
  round?: boolean,
  across?: IAutoMovieVector3,
): IModelForm {
  const direction: IAutoMovieVector3 = subtract(b, a);
  const height: number = Math.hypot(direction.x, direction.y, direction.z);
  if (!(height > 0)) throw new RangeError("A bar needs distinct endpoints");
  const midpoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
  // Keep a rim vertex at the crown of a horizontal cylinder. Its faceted
  // collider must carry a contact at the declared radius above the shaft.
  const width: IAutoMovieVector3 | undefined = across ??
    (typeof profile === "number" && !round && direction.y === 0 ? { x: 0, y: 1, z: 0 } : undefined);
  const frame = width ? facing(midpoint, direction, width)
    : of(midpoint, shortestArcBetween({ x: 0, y: 1, z: 0 }, direction));
  return primitiveForm(typeof profile === "number"
    ? { type: round ? "capsule" : "cylinder", radius: profile, height }
    : { type: "box", ...profile, height },
  frame);
}
