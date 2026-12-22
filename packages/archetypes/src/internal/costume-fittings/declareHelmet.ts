import type { IAutoMovieModelShapeTube } from "@automovie/interface";

import { ARMOUR_PLATE } from "./ARMOUR_PLATE";
import { HELMET_COVER } from "./HELMET_COVER";
import { HELMET_RIM } from "./HELMET_RIM";
import type { IArmourShell } from "./IArmourShell";

/** Latitude at which the eye opening ends and the jaw opening begins, degrees. */
const BROW: number = -22.5;

/** A full crown and the selected record's eye and jaw openings. */
export function declareHelmet(fitted: boolean, closed: boolean): IArmourShell {
  const ball = { dimension: "shellRadius" } as const;
  const radii = fitted ? { x: ball, y: ball, z: ball } : {
    x: { operator: "*", left: 0.5, right: { dimension: "width" } },
    y: { dimension: "crownRadius" },
    z: { operator: "*", left: 0.5, right: { dimension: "depth" } },
  } as const;
  const course = (
    id: string,
    from: number,
    to: number,
    arc: IAutoMovieModelShapeTube.IArc | null,
  ): IArmourShell.Part => ({
    id,
    ...ARMOUR_PLATE,
    shape: {
      type: "dome",
      radii,
      wall: { dimension: "thickness" },
      latitude: { from, to },
      latitudes: (to - from) / 22.5,
      longitudes: arc === null ? 16 : (arc.to - arc.from) / 22.5,
      ...(arc === null ? {} : { arc }),
      touch: fitted ? "face" : "vertex",
    },
  });
  const models = closed ? (["met23232", "met26508"] as const) : (["met26453", "met25388"] as const);
  return {
    parts: [
      course("bowl", 0, 90, null),
      ...models.flatMap((option) => {
        const cover = HELMET_COVER[option];
        const when = { axis: "model", option };
        return [
          { ...course("upper", BROW, 0, cover.upper), when },
          { ...course("lower", HELMET_RIM - 90, BROW, cover.lower), when },
        ];
      }),
    ],
    connections: [
      ...(fitted ? [] : [{
        parent: {
          part: null,
          offset: { y: { operator: "*", left: 0.5, right: { dimension: "height" } } },
        },
        child: { part: "bowl", align: { y: "max" } },
      } as const]),
      { parent: { part: "bowl" }, child: { part: "upper" } },
      { parent: { part: "bowl" }, child: { part: "lower" } },
    ],
  };
}
