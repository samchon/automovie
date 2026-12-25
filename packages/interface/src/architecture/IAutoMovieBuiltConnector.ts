/**
 * A way between spaces.
 *
 * Its course is that of the links of the route graph whose `connectorId` is
 * `${layer.id}/${id}`: the points, the steps with the height of each, the clear width
 * and height, the directions and the times at which it stands open.
 */
export interface IAutoMovieBuiltConnector {
  /** Identity within the layer. */
  id: string;

  /**
   * What people call it, such as a stair, a lift or a rope bridge, not blank.
   *
   * It is a name alone. How it is passed is read from the sections of its links.
   */
  kind: string;

  /**
   * The spaces that it serves, each once and in the order in which it reaches them,
   * such as every floor of a lift.
   *
   * @minItems 2
   */
  spaces: string[];

  /** The elements that carry it, such as its steps or its door. */
  elements: string[];
}
