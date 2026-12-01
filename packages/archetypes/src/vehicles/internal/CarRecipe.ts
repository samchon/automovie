
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

export namespace CarRecipe {

  export function pedalPlane(seatHeight: number): number {
    const z: number = seatHeight * 100;
    return 78.96 - 0.15 * z - 0.0173 * z * z;
  }

  export function seatAft(seatHeight: number): number {
    const z: number = seatHeight * 1000;
    return (793.7 + 0.903387 * z - 0.00225518 * z * z) / 1000;
  }

  export function ackermann(
    centre: number,
    wheelbase: number,
    side: number,
  ): number {
    const tangent: number = Math.tan(centre * AutoMovieArchetypeUnits.DEGREE);
    return (
      (Math.atan2(wheelbase * tangent, wheelbase - side * tangent) * 180) /
      Math.PI
    );
  }

  /** The `HANDLE`. */
  export interface IHandle {
    drop: number;
    aft: number;
    length: number;
  }
}
