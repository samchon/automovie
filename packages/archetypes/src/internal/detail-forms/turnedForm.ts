import type { IAutoMovieModelDrawingFinish } from "@automovie/interface";

import type { IDetailForm } from "./IDetailForm";

/** The axis whose half size is the radius of a form about each axis. */
const RADIUS = { x: "z", y: "x", z: "y" } as const;

/** A solid turned about an axis, told from its lower end up. */
export function turnedForm(
  meridian: readonly (
    | readonly [radius: IDetailForm.Length<never>, height: IDetailForm.Length<never>, rise?: IDetailForm.Length<never>]
    | IAutoMovieModelDrawingFinish.IMeridianArc
  )[],
  axis: IDetailForm.Axis = "y",
): IDetailForm.Dress {
  return {
    type: "finish",
    unit: RADIUS[axis],
    bodies: [{
      form: {
        type: "turned",
        axis,
        meridian: meridian.map((point) => {
          if ("center" in point) return point;
          const [radius, height, rise = 0] = point;
          return [radius, rise === 0 ? height : [height, rise]] as const;
        }),
      },
    }],
  };
}
