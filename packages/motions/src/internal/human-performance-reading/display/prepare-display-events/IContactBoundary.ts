export interface IContactBoundary {
  readonly type: "start" | "end";
  readonly time: number;
  readonly id: number;
  readonly order: number;
}
