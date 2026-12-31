/** A pin between two rigid links where it stands on their track. */
export interface ICoursePin {
  /** Metres along the track. Before its start and beyond its end the track goes straight on. */
  readonly way: number;
  readonly x: number;
  readonly z: number;

  /** Direction of the track there, degrees from `+Z` toward `+X`. */
  readonly heading: number;
  readonly sine: number;
  readonly cosine: number;
}
