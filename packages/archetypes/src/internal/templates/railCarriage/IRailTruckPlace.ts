export interface IRailTruckPlace {
  readonly id: string;
  readonly station: number;
  readonly axles?: number | readonly number[];
}
