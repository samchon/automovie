import {
  AutoMovieArchetypeBall,
  AutoMovieArchetypeDrawSession,
  type AutoMovieArchetypeSphericalBall,
} from "@automovie/archetypes";

/** Read the unseeded sport diameter in metres without drawing mass or building a prop. */
export function stockBallRadius(kind: AutoMovieArchetypeSphericalBall.Kind): number {
  const draw = new AutoMovieArchetypeDrawSession("ball", AutoMovieArchetypeBall.UNITS, undefined);
  return draw.dimensions({ diameter: AutoMovieArchetypeBall.BANDS[kind].diameter! }).diameter / 2;
}
