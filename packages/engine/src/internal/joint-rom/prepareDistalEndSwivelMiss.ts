import type { IAutoMovieSwivelArcs, IAutoMovieVector3 } from "@automovie/interface";
import { DEG2RAD } from "../rotation/quaternion";
import { prepareSphericalBoxMiss } from "./prepareSphericalBoxMiss";
import type { IDistalEndSwivelReadingsProps } from "../kinematics/distal-swivel/IDistalEndSwivelReadingsProps";
import type { IDistalEndSwivelReader } from "../kinematics/distal-swivel/IDistalEndSwivelReader";
import { prepareDistalEndSwivelReadings } from "../kinematics/distal-swivel/prepareDistalEndSwivelReadings";
import type { IDistalEndSwivelReadings } from "../kinematics/distal-swivel/IDistalEndSwivelReadings";
import { ROM_TOLERANCE } from "./ROM_TOLERANCE";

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
      const cos: number = Math.cos(
        swivel * DEG2RAD,
      );
      const sin: number = Math.sin(
        swivel * DEG2RAD,
      );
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
