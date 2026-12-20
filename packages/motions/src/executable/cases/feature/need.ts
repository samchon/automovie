import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";

/** Read staging only when the selected case needs it. */
export function need<T>(input: T | undefined, message: string): T {
  if (input === undefined) throw new MissingMotionFeatureInput(message);
  return input;
}
