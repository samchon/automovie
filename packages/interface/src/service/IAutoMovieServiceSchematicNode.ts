/** One serviceNetworkSchematic node projected into horizontal metre coordinates. */
export interface IAutoMovieServiceSchematicNode {
  /** Stable node identity. */
  id: string;
  /** What the author calls the node. */
  kind: string;
  /** World `x` in metres. */
  x: number;
  /** World `z` in metres, the schematic's vertical axis. */
  y: number;
}
