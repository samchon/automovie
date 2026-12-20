export interface ITrafficEvent {
  time: number;
  type: "changeLeft" | "changeRight" | "stop" | "go" | "brake" | "leave";
}
