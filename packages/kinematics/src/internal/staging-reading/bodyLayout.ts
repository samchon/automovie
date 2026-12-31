import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IReading } from "./IReading";
import { layoutRig } from "./layoutRig";

/** The numbered names of a body's rig, or `null` for a refused rig. They are numbered once. */
export function bodyLayout(
  { rigs, layouts }: Pick<IReading, "rigs" | "layouts">,
  body: number,
): AutoMovieGeometryRigReadingOperations.IRigLayout | null {
  const known: AutoMovieGeometryRigReadingOperations.IRigLayout | undefined = layouts.get(body);
  if (known !== undefined) return known;
  const rig: IAutoMovieResolvedRig | null = rigs[body] ?? null;
  if (rig === null) return null;
  const layout: AutoMovieGeometryRigReadingOperations.IRigLayout = layoutRig(rig);
  layouts.set(body, layout);
  return layout;
}
