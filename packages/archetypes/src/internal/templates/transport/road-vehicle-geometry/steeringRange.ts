import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * Endpoints of the road wheel's steering law at the two axle locks.
 *
 * The inside wheel turns farther. A part axis needs both stops before the
 * compiler samples the coupling, so give it the same triangle as steerWheel.
 *
 * @param lock Angle at the centre of the front axle in degrees.
 * @param wheelbase Distance between the two axles in metres.
 * @param offset Wheel centre from the axle midpoint in metres, positive left.
 */
export function steeringRange(
  lock: Measure,
  wheelbase: Measure,
  offset: Measure,
): readonly [Measure, Measure] {
  const tangent: Measure = { function: "tan", of: lock };
  const correction: Measure = {
    operator: "*",
    left: { operator: "/", left: offset, right: wheelbase },
    right: tangent,
  };
  return [
    {
      function: "atan",
      of: {
        operator: "/",
        left: { operator: "*", left: -1, right: tangent },
        right: { operator: "+", left: 1, right: correction },
      },
    },
    {
      function: "atan",
      of: {
        operator: "/",
        left: tangent,
        right: { operator: "-", left: 1, right: correction },
      },
    },
  ];
}

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
