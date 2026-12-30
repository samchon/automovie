import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/** Fractions of station and transverse displacement at one step of a quarter ellipse. */
export function quarterStep(
  tangent: "start" | "end",
  share: number,
): readonly [station: number, displacement: number] {
  const angle = (Math.PI / 2) * share;
  const sine = sinBinary64(angle);
  const rise = 1 - cosBinary64(angle);
  return tangent === "start" ? [sine, rise] : [rise, sine];
}
