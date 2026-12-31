import type {
  IAutoMovieRigLoose,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigLooseSheet,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scaleLineMatter } from "./scaleLineMatter";

/**
 * State loose matter for a part that is drawn at another size and made of the same material.
 *
 * Every length grows by the factor, its thickness too. A cord then stretches by its section,
 * which grows by the square, and bends by the fourth power. A sheet stretches by its
 * thickness and bends by the cube of it. Strains, times and pressures stay as stated.
 *
 * @param factor Size of the drawn part over that of the stated one.
 */
export function scaleLoose(row: IAutoMovieRigLoose, factor: number): IAutoMovieRigLoose {
  if (row.type === "joints") return row;
  const area: number = factor * factor;
  const volume: number = area * factor;
  const own: Pick<IAutoMovieRigLooseMatter, "rest" | "begin" | "fixed" | "carries"> = {
    rest: grown(row.rest),
    ...(row.begin && { begin: grown(row.begin) }),
    fixed: row.fixed.map((fixed) => ({ ...fixed, ...(fixed.at && { at: grown(fixed.at) }) })),
    ...(row.carries && {
      carries: row.carries.map((one) => ({
        ...one,
        ...(one.mass !== undefined && { mass: one.mass * volume }),
        ...(one.reach !== undefined && { reach: one.reach * factor }),
      })),
    }),
  };
  switch (row.type) {
    case "cord":
      return {
        ...row,
        ...own,
        ...(row.guides && {
          guides: row.guides.map((guide) => ({
            ...guide,
            center: point(guide.center),
            radius: guide.radius * factor,
          })),
        }),
        radius: row.radius * factor,
        density: row.density * area,
        ...scaleLineMatter({ stretch: row.stretch, bend: row.bend, twist: row.twist }, factor),
        ...(row.flat && {
          flat: {
            ...row.flat,
            ...(row.flat.thickness !== undefined && { thickness: row.flat.thickness * factor }),
            bend: row.flat.bend * area * area,
          },
        }),
      };
    case "sheet":
      return {
        ...row,
        ...own,
        ...(row.flat && { flat: grown(row.flat) }),
        thickness: row.thickness * factor,
        density: row.density * factor,
        stretch: row.stretch === null ? null : row.stretch * factor,
        ...(row.across !== undefined && {
          across: row.across === null ? null : row.across * factor,
        }),
        shear: row.shear === null ? null : row.shear * factor,
        bend: row.bend * volume,
        ...(row.panels && { panels: row.panels.map(panel) }),
      };
    case "volume":
      return { ...row, ...own };
  }

  function grown(values: Float64Array): Float64Array {
    return values.map((value) => value * factor);
  }

  function point({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: x * factor, y: y * factor, z: z * factor };
  }

  function panel(run: IAutoMovieRigLooseSheet.IPanel): IAutoMovieRigLooseSheet.IPanel {
    const { thickness, density, stretch, across, shear, bend } = run;
    return {
      ...run,
      ...(thickness !== undefined && { thickness: thickness * factor }),
      ...(density !== undefined && { density: density * factor }),
      ...(stretch !== undefined && { stretch: stretch === null ? null : stretch * factor }),
      ...(across !== undefined && { across: across === null ? null : across * factor }),
      ...(shear !== undefined && { shear: shear === null ? null : shear * factor }),
      ...(bend !== undefined && { bend: bend * volume }),
    };
  }
}
