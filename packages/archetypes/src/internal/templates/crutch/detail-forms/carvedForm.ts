import type { IDetailForm } from "./IDetailForm";

/** Rounded sections along an axis, straight from one to the next. */
export function carvedForm(
  axis: IDetailForm.Axis,
  stations: readonly IDetailForm.Station[],
): IDetailForm.Dress {
  return {
    type: "finish",
    bodies: [
      {
        form: {
          type: "drawn",
          axis,
          stations: stations.map(([at, wide, high, power, du = 0, dv = 0]) => ({
            at,
            section: {
              type: "ellipse",
              half: [wide, high],
              ...(power !== undefined && { power }),
              ...((du !== 0 || dv !== 0) && { centre: [du, dv] as const }),
            },
          })),
        },
      },
    ],
  };
}
