/** What a mass keeps of its motion at the begin of a phase, along one axis. */
export interface IMassJump {
  /** Factor of the place, the speed and the acceleration before. */
  readonly kept: number;

  /** Added to the place, metres, to the speed and to the acceleration. */
  readonly place: number;
  readonly speed: number;
  readonly acceleration: number;
}
