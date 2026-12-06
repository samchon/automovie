/**
 * Clinical triples indexed by their written bone names.
 */
export type AdmittedSupportPostureJoints = Readonly<
  Record<string, readonly [number, number, number] | undefined>
>;
