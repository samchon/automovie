import { digest } from "../content";
import { describeLayout } from "./describeLayout";

/** The digest that changes when either the form of the bytes or the program changes. */
export function describeProgram(identity: string): string {
  return digest(["staged-motion", describeLayout(), identity]);
}
