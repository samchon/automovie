import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/**
 * List the coordinates whose value or rate a statement states, each once, whatever else moves.
 *
 * A goal on a frame names those that may move for it, and a relation those that let go, so
 * neither states one.
 */
export function listStated(
  { statement, bodies, coordinates }: IAutoMovieResolvedStatement,
): readonly { readonly body: number; readonly coordinate: number }[] {
  // Several keys name one coordinate.
  const open = (uses: readonly IAutoMovieResolvedCoordinateUse[]) =>
    uses
      .flatMap(({ body, coordinates: numbers }) => Array.from(numbers, (
        coordinate,
      ) => ({ body, coordinate })))
      .filter((one, index, all) => all.findIndex(({ body, coordinate }) => body === one.body && coordinate === one.coordinate) === index);
  switch (statement.type) {
    case "base": {
      // The values of the keys are the first coordinates that a base names.
      const count: number = statement.keys.reduce(
        (sum, key) => sum + key.values.length,
        0,
      );
      return open(coordinates.slice(0, count)).filter(
        ({ body }) => body === bodies[0],
      );
    }
    case "keys":
      return open(coordinates);
    case "lock":
      return open(coordinates.slice(0, statement.coordinates.length));
    case "path":
      return statement.course.type === "rate"
        ? open(coordinates.slice(0, 1))
        : [];
    case "goal":
      return statement.aim.type === "measure" && statement.aim.measure.type === "coordinate"
        ? open(coordinates.slice(0, 1))
        : [];
    case "addition":
    case "condition":
    case "coupling":
    case "cut":
    case "influence":
    case "instant":
    case "manner":
    case "meeting":
    case "relation":
    case "release":
    case "replace":
    case "set":
    case "shape":
      return [];
  }
}
