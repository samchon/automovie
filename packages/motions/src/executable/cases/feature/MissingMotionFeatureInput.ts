/** The case lacks authored data and has not been submitted to the compiler. */
export class MissingMotionFeatureInput extends Error {}

/** Read staging only when the selected case needs it. */
export function need<T>(input: T | undefined, message: string): T {
  if (input === undefined) throw new MissingMotionFeatureInput(message);
  return input;
}
