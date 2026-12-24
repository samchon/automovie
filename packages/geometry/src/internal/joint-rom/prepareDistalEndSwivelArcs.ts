import type {
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySwivelArcsOperations } from "../../operations/AutoMovieGeometrySwivelArcsOperations";
import type { IDistalEndSwivelArcsProps } from "./IDistalEndSwivelArcsProps";

type IDistalEndSwivelReader = AutoMovieGeometryKinematicsOperations.IDistalEndSwivelReader;
type IDistalEndSwivelReadings = AutoMovieGeometryKinematicsOperations.IDistalEndSwivelReadings;
const prepareDistalEndSwivelReadings = AutoMovieGeometryKinematicsOperations.prepareDistalEndSwivelReadings;
const DEG2RAD = AutoMovieGeometryQuaternion.DEG2RAD;
const arcAboveMargin = AutoMovieGeometrySwivelArcsOperations.arcAboveMargin;
const combinedSinusoids = AutoMovieGeometrySwivelArcsOperations.combinedSinusoids;
const scaledSinusoid = AutoMovieGeometrySwivelArcsOperations.scaledSinusoid;
const unionArcs = AutoMovieGeometrySwivelArcsOperations.unionArcs;

export function prepareDistalEndSwivelArcs(
  props: IDistalEndSwivelArcsProps,
): (
  direction: (swivel: number) => IAutoMovieVector3,
) => IAutoMovieSwivelArcs.IArc[] | "all" | null {
  const reader: IDistalEndSwivelReader | null =
    prepareDistalEndSwivelReadings(props);
  if (reader === null) return (): null => null;
  const { abduction, flexion }: IDistalEndSwivelReader =
    reader;
  return (
    direction: (swivel: number) => IAutoMovieVector3,
  ): IAutoMovieSwivelArcs.IArc[] | "all" => {
    const {
      onFlexion,
      onAbduction,
      onTwist,
    }: IDistalEndSwivelReadings =
      reader.read(direction);
    const refusals: IAutoMovieSwivelArcs.ISinusoid[] = [];

    // Abduction, the middle angle: sin a = -d_flexion, inside [lo, hi] within
    // a quarter turn either way.
    if (abduction !== null) {
      const [lo, hi]: readonly [number, number] = abduction;
      const sine: IAutoMovieSwivelArcs.ISinusoid =
        scaledSinusoid(onFlexion, -1);
      if (hi < 90)
        refusals.push({
          ...sine,
          a: sine.a - Math.sin(hi * DEG2RAD),
        });
      if (lo > -90)
        refusals.push(
          scaledSinusoid(
            {
              ...sine,
              a: sine.a - Math.sin(lo * DEG2RAD),
            },
            -1,
          ),
        );
    }

    // Flexion, an outer angle: atan2(d_abduction, d_twist), past the upper end
    // where y cos β - x sin β is positive and past the lower where
    // x sin α - y cos α is, for an interval no wider than a half turn.
    if (flexion !== null) {
      const alpha: number = flexion[0] * DEG2RAD;
      const beta: number = flexion[1] * DEG2RAD;
      refusals.push(
        combinedSinusoids(
          onAbduction,
          Math.cos(beta),
          onTwist,
          -Math.sin(beta),
        ),
        combinedSinusoids(
          onTwist,
          Math.sin(alpha),
          onAbduction,
          -Math.cos(alpha),
        ),
      );
    }
    const arcs: IAutoMovieSwivelArcs.IArc[] = [];
    for (const refusal of refusals) {
      const arc: IAutoMovieSwivelArcs.IArc | "all" | null =
        arcAboveMargin(refusal, props.margin);
      if (arc === "all") return "all";
      if (arc !== null) arcs.push(arc);
    }
    return unionArcs(arcs);
  };
}
