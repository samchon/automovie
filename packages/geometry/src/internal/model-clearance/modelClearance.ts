import type {
  IAutoMovieModelConnection,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PLACEMENT_ACCURACY } from "../built-environment-limits/PLACEMENT_ACCURACY";
import type { IModelForm } from "../model-form/IModelForm";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { modelPartForms } from "../model-runtime/modelPartForms";
import { modelPartName } from "../model-runtime/modelPartName";
import { GjkEnclosure } from "../physical-shape/gjk/GjkEnclosure";
import type { IGjkEnclosedVector } from "../physical-shape/gjk/IGjkEnclosedVector";
import type { IGjkInterval } from "../physical-shape/gjk/IGjkInterval";
import { toGjkExactVector as vector } from "../physical-shape/gjk/toGjkExactVector";
import { add, dot, normalize, scale } from "../vectors/vector3";
import type { IClearanceSolid } from "./IClearanceSolid";
import { boxClearance } from "./boxClearance";
import { clearanceRange } from "./clearanceRange";
import { clearanceSolid } from "./clearanceSolid";
import { convexClearance } from "./convexClearance";
import { sphereClearance } from "./sphereClearance";

// Every member translates by the same signed distance in model metres.
// Coming back from +infinity encounters the greatest pair entry first.
// A miss cannot support the group, even if its axial span is the tallest.
export function modelClearance(
  moving: readonly IModelPlacement[], clear: IAutoMovieModelConnection.IClear,
  place: (id: string) => IModelPlacement,
): IAutoMovieVector3 {
  const { gap, parts } = clear;
  const direction: IAutoMovieVector3 = normalize(clear.toward);
  if (dot(direction, direction) <= 0)
    throw new RangeError("Clearance requires a nonzero direction");
  if (gap < 0) throw new RangeError(`Invalid clearance gap ${gap} m`);
  if (!moving.length || !parts.length)
    throw new RangeError("Clearance needs a moving part and a support");
  const names: Set<string> = new Set(moving.map(({ element }) => element.id));
  const members: IClearanceSolid[] = moving.flatMap((item) =>
    solids(item, item.forms, item.element.id),
  );
  const obstacles: IClearanceSolid[] = parts.flatMap((part) => {
    const id: string = modelPartName(part)!;
    if (names.has(id))
      throw new RangeError(`Moving part ${id} cannot support its own clearance`);
    const item: IModelPlacement = place(id);
    return solids(
      item,
      modelPartForms(item, part),
      typeof part === "string" ? part : JSON.stringify(part),
    );
  });
  const math: GjkEnclosure = new GjkEnclosure();
  let low: number = -Infinity;
  let high: number = -Infinity;
  for (const a of members) for (const b of obstacles) {
    let hit: IGjkInterval | null;
    if (gap === 0 && a.box && b.box) {
      hit = boxClearance(a.box, b.box, direction, math);
    } else {
      const range: IGjkInterval | null = clearanceRange(
        a,
        b,
        direction,
        gap,
        math,
      );
      if (!range || range[1] <= low) continue;
      hit = a.points.length === 1 && b.points.length === 1
        ? sphereClearance(a, b, direction, gap)
        : convexClearance(a, b, direction, gap, range, math);
    }
    if (!hit) continue;
    low = Math.max(low, hit[0]);
    high = Math.max(high, hit[1]);
  }
  if (high === -Infinity)
    throw new RangeError(`No supporting contact for ${[...names].join(", ")} with ${JSON.stringify(parts)} at ${gap} m`);
  // Check the actual rounded frame shifts against the joint contact
  // interval. A large nominal offset can swallow the entire translation.
  const delta: IAutoMovieVector3 = scale(direction, high);
  const travel: IGjkEnclosedVector = math.scale(vector(direction), [low, high]);
  for (const item of moving) {
    const origin: IAutoMovieVector3 = item.frame.translation;
    const shift: IGjkEnclosedVector = math.difference(
      vector(add(origin, delta)),
      vector(origin),
    );
    const residual: number = math.normUpper(math.difference(shift, travel));
    if (residual > PLACEMENT_ACCURACY)
      throw new RangeError(`Clearance of ${item.element.id} in [${low}, ${high}] m has ${residual} m position uncertainty`);
  }
  return delta;

  function solids(
    item: IModelPlacement,
    forms: readonly IModelForm[],
    name: string,
  ): IClearanceSolid[] {
    if (item.element.drawn)
      throw new RangeError(`Drawing-only part ${name} has no clearance solid`);
    if (!forms.length)
      throw new RangeError(`Missing clearance geometry on ${name}`);
    return forms.map((form, index) =>
      clearanceSolid(
        forms.length === 1 ? name : `${name}[${index}]`,
        item.frame,
        form,
      ),
    );
  }
}
