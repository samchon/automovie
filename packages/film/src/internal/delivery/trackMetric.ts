import type { AutoMovieExportMetric } from "@automovie/interface";

export function trackMetric(property: string): AutoMovieExportMetric {
  switch (property) {
    case "translation":
    case "range": return "position-m";
    case "rotation":
    case "yfov":
    case "coneAngle": return "angle-rad";
    case "scale": return "scale";
    case "color": return "linear-rgb";
    case "intensity": return "intensity-cd";
    default: return "weight";
  }
}
