export interface ITrafficRefusal {
  success: false;
  type: "lanes" | "vehicles" | "overlap" | "seconds";
  axis: string;
  value: number;
  fix: string;
  range?: { minimum?: number; maximum?: number; unit: string } | null;
}
