export interface IMixEventPropagation {
  profile: string;
  arrivalFrame: number;
  arrivalTimeSeconds: number;
  distanceGain: number;
  highFrequencyGain: number | null;
  boundary: "inside-segment" | "carried-across-cut" | "trimmed-at-segment";
}
