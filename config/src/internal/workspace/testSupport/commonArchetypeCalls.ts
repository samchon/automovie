import { initialCommonCalls } from "./initialCommonCalls.ts";
import { mountAndShirtCalls } from "./mountAndShirtCalls.ts";

/** All shared public operations in declaration order. */
export const commonArchetypeCalls = [...initialCommonCalls, ...mountAndShirtCalls];
