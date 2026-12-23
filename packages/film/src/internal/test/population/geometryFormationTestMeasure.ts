import { IAutoMovieProductionDesign } from "@automovie/interface";
import { AutoMovieFilmObservation } from "../../../operations/AutoMovieFilmObservation";
import { GEOMETRY_FORMATION_TEST_WORLD as WORLD } from "./GEOMETRY_FORMATION_TEST_WORLD";
import { geometryFormationTestContract as contract } from "./geometryFormationTestContract";
import { geometryFormationTestUnit as unit } from "./geometryFormationTestUnit";
import type { IGeometryFormationTestMeasureProps } from "./IGeometryFormationTestMeasureProps";

const PRODUCTION: Pick<IAutoMovieProductionDesign, "frameFormat"> = {
  frameFormat: { width: 200, height: 100, fps: 24, colorSpace: "srgb" },
};

/**
 * Measure the requested formation from the existing design and compiled shot
 * records.
 */
export function geometryFormationTestMeasure(
  props: IGeometryFormationTestMeasureProps,
): ReturnType<typeof AutoMovieFilmObservation.measure> {
  return AutoMovieFilmObservation.measure({
    request: {
      query: "formation",
      formation: props.formation ?? "unit",
      ...(props.shot === undefined ? {} : { shot: props.shot }),
      ...(props.time === undefined ? {} : { time: props.time }),
      ...(props.tolerance === undefined ? {} : { tolerance: props.tolerance }),
    },
    design: {
      production:
        props.production === undefined ? PRODUCTION : props.production,
      world: props.world === undefined ? WORLD : props.world,
      formations: new Map([["unit", props.design ?? unit()]]),
      shots:
        props.contracts ??
        new Map([
          ["march", contract(true)],
          ["elsewhere", contract(false)],
        ]),
    },
    compiled: props.compiled,
  });
}
