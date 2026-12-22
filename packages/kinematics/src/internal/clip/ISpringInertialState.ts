/** Closed-form offset state returned by stateless spring-damper inertialization. */
export interface ISpringInertialState {
  readonly offset: number;
  readonly velocity: number;
  readonly acceleration: number;
}
