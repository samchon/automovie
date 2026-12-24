/** Storage that one animated node property accepts. */
export interface IAnimationOutput {
  type: "SCALAR" | "VEC3" | "VEC4";
  /** Whether normalized 8-bit and 16-bit integers are legal beside float. */
  normalized: boolean;
}
