/** One way a source asks for its own location. */
export interface ILocationMarker {
  /** The free name a bundle holds in its place. */
  marker: string;

  /** What it reads in a source at this absolute path. */
  value(file: string): string;
}
