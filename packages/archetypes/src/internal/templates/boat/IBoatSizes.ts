export interface IBoatSizes {
  readonly bottom: number;
  readonly floor: Readonly<{ readonly beam: number; readonly length: number; readonly thickness: number }>;
  readonly post: number;
  readonly plank: number;
  readonly transom: number;
  readonly seat: number;
  readonly ledge: number;
}
