export interface IDeliveryNode {
  readonly children?: readonly number[];
  readonly matrix?: readonly number[];
  translation?: ArrayLike<number>;
  rotation?: ArrayLike<number>;
  scale?: ArrayLike<number>;
  weights?: ArrayLike<number>;
}
