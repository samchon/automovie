import type {
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryJointRomOperations } from "../../operations/AutoMovieGeometryJointRomOperations";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";

type IDistalEndSwivelReader = AutoMovieGeometryKinematicsOperations.IDistalEndSwivelReader;
type IDistalEndSwivelReadings = AutoMovieGeometryKinematicsOperations.IDistalEndSwivelReadings;
type IDistalEndSwivelReadingsProps = AutoMovieGeometryKinematicsOperations.IDistalEndSwivelReadingsProps;
const prepareDistalEndSwivelReadings = AutoMovieGeometryKinematicsOperations.prepareDistalEndSwivelReadings;
const DEG2RAD = AutoMovieGeometryQuaternion.DEG2RAD;
const ROM_TOLERANCE = AutoMovieGeometryJointRomOperations.ROM_TOLERANCE;
const prepareSphericalBoxMiss = AutoMovieGeometryJointRomOperations.prepareSphericalBoxMiss;

export function prepareDistalEndSwivelMiss(
  props: IDistalEndSwivelReadingsProps,
): (
  direction: (swivel: number) => IAutoMovieVector3,
) => ((low: number, high: number) => number) | null {
  const reader: IDistalEndSwivelReader | null =
    prepareDistalEndSwivelReadings(props);
  if (reader === null) return (): null => null;
  const box: readonly [number, number] = reader.abduction ?? [-90, 90];
  const boxMiss: (x: number, y: number, z: number) => number =
    prepareSphericalBoxMiss(box, reader.flexion);
  return (
    direction: (swivel: number) => IAutoMovieVector3,
  ): ((low: number, high: number) => number) => {
    const {
    onFlexion,
    onAbduction,
    onTwist,
  }: IDistalEndSwivelReadings =
    reader.read(direction);
    const radius: number = Math.max(
      Math.hypot(onFlexion.b, onAbduction.b, onTwist.b),
      Math.hypot(onFlexion.c, onAbduction.c, onTwist.c),
    );

  // The direction's distance from the box at one swivel, degrees
  // (`sphericalBoxMiss`).
    function at(swivel: number): number {
      const cos: number = Math.cos(swivel * DEG2RAD);
      const sin: number = Math.sin(swivel * DEG2RAD);
      function value(f: IAutoMovieSwivelArcs.ISinusoid): number {
        return f.a + f.b * cos + f.c * sin;
      }
      const length: number = Math.hypot(
        value(onFlexion),
        value(onAbduction),
        value(onTwist),
      );
      if (length <= 1e-9) return 0;
      const x: number = value(onFlexion) / length;
      const y: number = value(onAbduction) / length;
      const z: number = value(onTwist) / length;
      return boxMiss(x, y, z);
    }
    return (low: number, high: number): number =>
    Math.max(
      0,
      at((low + high) / 2) -
        (radius * (high - low)) / 2 -
        ROM_TOLERANCE,
    );
  };
}
